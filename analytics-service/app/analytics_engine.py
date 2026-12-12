from collections import Counter
from typing import List
from app.models import (
    EmployeeMetricInput,
    WorkforceAnalyticsResponse,
    AttritionRiskItem,
    PayrollForecastRequest,
    PayrollForecastResponse,
    MonthlyForecastPoint,
)


def compute_workforce_analytics(employees: List[EmployeeMetricInput]) -> WorkforceAnalyticsResponse:
    total_headcount = len(employees)
    total_gross = sum(e.base_salary + e.hra + e.allowances for e in employees)
    avg_attendance = round(sum(e.attendance_rate for e in employees) / total_headcount, 2)
    avg_rating = round(sum(e.performance_rating for e in employees) / total_headcount, 2)
    dept_counts = dict(Counter(e.department for e in employees))

    risks: List[AttritionRiskItem] = []
    for emp in employees:
        # Deterministic weighted attrition risk model (0 - 100 scale)
        attendance_penalty = max(0.0, (92.0 - emp.attendance_rate) * 2.2)
        leave_penalty = min(25.0, emp.leave_days_taken * 1.5)
        perf_penalty = max(0.0, (3.5 - emp.performance_rating) * 15.0)
        score = round(min(100.0, attendance_penalty + leave_penalty + perf_penalty), 2)

        if score >= 50.0:
            level = "HIGH"
        elif score >= 25.0:
            level = "MEDIUM"
        else:
            level = "LOW"

        if attendance_penalty >= leave_penalty and attendance_penalty >= perf_penalty and attendance_penalty > 0:
            driver = "Low attendance rate"
        elif perf_penalty >= leave_penalty and perf_penalty > 0:
            driver = "Below-target performance rating"
        elif leave_penalty > 12:
            driver = "Elevated leave utilization"
        else:
            driver = "Stable engagement metrics"

        risks.append(
            AttritionRiskItem(
                employee_id=emp.employee_id,
                department=emp.department,
                risk_score=score,
                risk_level=level,
                primary_driver=driver,
            )
        )

    return WorkforceAnalyticsResponse(
        total_headcount=total_headcount,
        total_monthly_gross_payroll=round(total_gross, 2),
        average_attendance_rate=avg_attendance,
        average_performance_rating=avg_rating,
        department_headcount=dept_counts,
        attrition_risks=risks,
    )


def compute_payroll_forecast(req: PayrollForecastRequest) -> PayrollForecastResponse:
    monthly_increment_factor = 1.0 + (req.annual_increment_pct / 100.0 / 12.0)
    running_payroll = req.current_monthly_payroll
    running_headcount = req.headcount
    breakdown: List[MonthlyForecastPoint] = []
    total_spend = 0.0

    for m in range(1, req.months + 1):
        running_payroll = (running_payroll * monthly_increment_factor) + (
            req.planned_hires_per_month * req.avg_new_hire_ctc
        )
        running_headcount += req.planned_hires_per_month
        rounded_payroll = round(running_payroll, 2)
        total_spend += rounded_payroll

        breakdown.append(
            MonthlyForecastPoint(
                month_index=m,
                projected_headcount=running_headcount,
                projected_monthly_payroll=rounded_payroll,
            )
        )

    return PayrollForecastResponse(
        horizon_months=req.months,
        total_projected_spend=round(total_spend, 2),
        monthly_breakdown=breakdown,
    )