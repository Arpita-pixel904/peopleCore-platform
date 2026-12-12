from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_workforce_analytics_and_attrition_risk():
    payload = {
        "employees": [
            {
                "employee_id": "EMP-001",
                "department": "Engineering",
                "base_salary": 55000,
                "hra": 22000,
                "allowances": 13000,
                "attendance_rate": 96.5,
                "leave_days_taken": 2,
                "performance_rating": 4.5,
            },
            {
                "employee_id": "EMP-009",
                "department": "Operations",
                "base_salary": 40000,
                "hra": 16000,
                "allowances": 9000,
                "attendance_rate": 72.0,
                "leave_days_taken": 12,
                "performance_rating": 2.4,
            },
        ]
    }
    res = client.post("/api/v1/analytics/workforce", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["total_headcount"] == 2
    assert data["total_monthly_gross_payroll"] == 155000.0
    assert data["department_headcount"] == {"Engineering": 1, "Operations": 1}

    emp_009 = next(r for r in data["attrition_risks"] if r["employee_id"] == "EMP-009")
    assert emp_009["risk_level"] == "HIGH"


def test_payroll_forecast_horizon():
    payload = {
        "current_monthly_payroll": 400000,
        "headcount": 4,
        "planned_hires_per_month": 1,
        "avg_new_hire_ctc": 75000,
        "annual_increment_pct": 12.0,
        "months": 3,
    }
    res = client.post("/api/v1/analytics/payroll-forecast", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["horizon_months"] == 3
    assert len(data["monthly_breakdown"]) == 3
    assert data["monthly_breakdown"][-1]["projected_headcount"] == 7
    assert data["total_projected_spend"] > 1200000


def test_invalid_payload_returns_422():
    res = client.post("/api/v1/analytics/workforce", json={"employees": []})
    assert res.status_code == 422