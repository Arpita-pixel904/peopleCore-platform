import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../app.js';
import { getWorkforceInsights } from '../services/analyticsClient.js';

let backendServer;
let backendUrl;
let mockPythonServer;
let mockPythonUrl;

before(async () => {
  await new Promise((resolve) => {
    backendServer = app.listen(0, () => {
      backendUrl = `http://127.0.0.1:${backendServer.address().port}`;
      resolve();
    });
  });

  // Mock upstream Python FastAPI server for deterministic contract test
  await new Promise((resolve) => {
    mockPythonServer = http.createServer((req, res) => {
      if (req.url === '/api/v1/analytics/workforce' && req.method === 'POST') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            total_headcount: 4,
            total_monthly_gross_payroll: 463000,
            average_attendance_rate: 95.0,
            average_performance_rating: 4.2,
            department_headcount: { Engineering: 2, 'Human Resources': 1, Finance: 1 },
            attrition_risks: [],
          })
        );
      } else {
        res.writeHead(404);
        res.end();
      }
    });
    mockPythonServer.listen(0, () => {
      mockPythonUrl = `http://127.0.0.1:${mockPythonServer.address().port}`;
      resolve();
    });
  });
});

after(() => {
  backendServer.close();
  mockPythonServer.close();
});

describe('Assessment 09: Backend-to-Python Service Integration & Resilience', () => {
  it('1. Blocks regular EMPLOYEE role from accessing workforce & payroll analytics endpoints', async () => {
    const res = await fetch(`${backendUrl}/api/v1/analytics/workforce`, {
      headers: { 'x-user-role': 'EMPLOYEE', 'x-user-id': 'EMP-001' },
    });
    assert.equal(res.status, 403);
  });

  it('2. Successfully integrates with upstream Python FastAPI analytics service when healthy', async () => {
    const result = await getWorkforceInsights({ serviceUrl: mockPythonUrl });
    assert.equal(result.source, 'PYTHON_FASTAPI_SERVICE');
    assert.equal(result.degraded, false);
    assert.equal(result.analytics.total_headcount, 4);
  });

  it('3. Degrades gracefully to local deterministic fallback when Python service is unreachable', async () => {
    const res = await fetch(`${backendUrl}/api/v1/analytics/workforce`, {
      headers: {
        'x-user-role': 'HR_OFFICER',
        'x-user-id': 'EMP-003',
        'x-simulate-analytics-down': 'true',
      },
    });
    assert.equal(res.status, 200);
    const { data } = await res.json();
    assert.equal(data.source, 'DEGRADED_FALLBACK');
    assert.equal(data.degraded, true);
    assert.ok(data.analytics.total_headcount >= 4);
  });

  it('4. Returns payroll forecast projection with fallback resilience for PAYROLL_SPECIALIST', async () => {
    const res = await fetch(`${backendUrl}/api/v1/analytics/payroll-forecast?months=3&plannedHiresPerMonth=1`, {
      headers: {
        'x-user-role': 'PAYROLL_SPECIALIST',
        'x-user-id': 'EMP-004',
        'x-simulate-analytics-down': 'true',
      },
    });
    assert.equal(res.status, 200);
    const { data } = await res.json();
    assert.equal(data.forecast.horizon_months, 3);
    assert.equal(data.forecast.monthly_breakdown.length, 3);
  });
});