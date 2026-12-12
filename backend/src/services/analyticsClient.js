import { store } from '../store/memoryStore.js';

const ANALYTICS_URL = process.env.ANALYTICS_SERVICE_URL || 'http://localhost:8000';
const TIMEOUT_MS = Number(process.env.ANALYTICS_TIMEOUT_MS || 2500);

function buildEmployeeMetricsPayload() {
  return {
    employees: store.employees.map((emp) => {
      const empLeaves = store.leaves
        .filter((l) => l.employeeId === emp.id && l.status === 'APPROVED')
        .reduce((sum, l) => sum + l.days, 0);

      return {
        employee_id: emp.id,
        department: emp.department,
        base_salary: emp.baseSalary,
        hra: emp.hra,
        allowances: emp.allowances,
        attendance_rate: 95.0,
        leave_days_taken: empLeaves,
        performance_rating: 4.2,
      };
    }),
  };
}

function computeLocalFallbackAnalytics(employees) {
  const totalHeadcount = employees.length;
  const totalMonthlyGross = employees.reduce(
    (sum, e) => sum + e.base_salary + e.hra + e.allowances,
    0
  );
  const deptCounts = {};
  for (const emp of employees) {
    deptCounts[emp.department] = (deptCounts[emp.department] || 0) + 1;
  }

  return {
    total_headcount: totalHeadcount,
    total_monthly_gross_payroll: totalMonthlyGross,
    average_attendance_rate: 95.0,
    average_performance_rating: 4.2,
    department_headcount: deptCounts,
    attrition_risks: employees.map((e) => ({
      employee_id: e.employee_id,
      department: e.department,
      risk_score: 12.0,
      risk_level: 'LOW',
      primary_driver: 'Fallback baseline heuristic',
    })),
  };
}

async function fetchWithTimeoutAndRetry(url, options, retries = 1) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`UPSTREAM_HTTP_${res.status}`);
      }
      return await res.json();
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
  }
  throw lastError;
}

export async function getWorkforceInsights({ serviceUrl = ANALYTICS_URL, forceDown = false } = {}) {
  const payload = buildEmployeeMetricsPayload();

  if (forceDown) {
    return {
      source: 'DEGRADED_FALLBACK',
      degraded: true,
      warning: 'Python analytics service unavailable; serving deterministic Node fallback.',
      analytics: computeLocalFallbackAnalytics(payload.employees),
    };
  }

  try {
    const data = await fetchWithTimeoutAndRetry(`${serviceUrl}/api/v1/analytics/workforce`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return {
      source: 'PYTHON_FASTAPI_SERVICE',
      degraded: false,
      analytics: data,
    };
  } catch (err) {
    return {
      source: 'DEGRADED_FALLBACK',
      degraded: true,
      warning: `Upstream analytics fallback triggered (${err.message})`,
      analytics: computeLocalFallbackAnalytics(payload.employees),
    };
  }
}

export async function getPayrollProjection({
  months = 6,
  plannedHiresPerMonth = 0,
  annualIncrementPct = 8.0,
  serviceUrl = ANALYTICS_URL,
  forceDown = false,
} = {}) {
  const currentMonthlyPayroll = store.employees.reduce(
    (sum, e) => sum + e.baseSalary + e.hra + e.allowances,
    0
  );
  const headcount = store.employees.length;

  if (!forceDown) {
    try {
      const data = await fetchWithTimeoutAndRetry(`${serviceUrl}/api/v1/analytics/payroll-forecast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_monthly_payroll: currentMonthlyPayroll,
          headcount,
          planned_hires_per_month: plannedHiresPerMonth,
          avg_new_hire_ctc: 70000,
          annual_increment_pct: annualIncrementPct,
          months,
        }),
      });
      return { source: 'PYTHON_FASTAPI_SERVICE', degraded: false, forecast: data };
    } catch (_) {
      // Fall through to local deterministic calculation
    }
  }

  // Deterministic degraded fallback projection
  const breakdown = [];
  let running = currentMonthlyPayroll;
  let runningHc = headcount;
  let totalSpend = 0;

  for (let m = 1; m <= months; m += 1) {
    running = running * (1 + annualIncrementPct / 100 / 12) + plannedHiresPerMonth * 70000;
    runningHc += plannedHiresPerMonth;
    const rounded = Number(running.toFixed(2));
    totalSpend += rounded;
    breakdown.push({
      month_index: m,
      projected_headcount: runningHc,
      projected_monthly_payroll: rounded,
    });
  }

  return {
    source: 'DEGRADED_FALLBACK',
    degraded: true,
    forecast: {
      horizon_months: months,
      total_projected_spend: Number(totalSpend.toFixed(2)),
      monthly_breakdown: breakdown,
    },
  };
}