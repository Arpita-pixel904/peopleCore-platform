from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.models import (
    WorkforceAnalyticsRequest,
    WorkforceAnalyticsResponse,
    PayrollForecastRequest,
    PayrollForecastResponse,
)
from app.analytics_engine import compute_workforce_analytics, compute_payroll_forecast

app = FastAPI(
    title="PeopleCore Workforce Analytics & Payroll Forecasting Service",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "peoplecore-analytics-service"}


@app.post("/api/v1/analytics/workforce", response_model=WorkforceAnalyticsResponse)
def workforce_analytics(payload: WorkforceAnalyticsRequest):
    return compute_workforce_analytics(payload.employees)


@app.post("/api/v1/analytics/payroll-forecast", response_model=PayrollForecastResponse)
def payroll_forecast(payload: PayrollForecastRequest):
    return compute_payroll_forecast(payload)