from typing import List, Literal
from pydantic import BaseModel, Field, field_validator


class EmployeeMetricInput(BaseModel):
    employee_id: str = Field(..., min_length=1)
    department: str = Field(..., min_length=1)
    base_salary: float = Field(..., gt=0)
    hra: float = Field(default=0, ge=0)
    allowances: float = Field(default=0, ge=0)
    attendance_rate: float = Field(..., ge=0, le=100)
    leave_days_taken: int = Field(..., ge=0)
    performance_rating: float = Field(..., ge=1.0, le=5.0)


class WorkforceAnalyticsRequest(BaseModel):
    employees: List[EmployeeMetricInput] = Field(..., min_length=1)


class PayrollForecastRequest(BaseModel):
    current_monthly_payroll: float = Field(..., gt=0)
    headcount: int = Field(..., ge=1)
    planned_hires_per_month: int = Field(default=0, ge=0)
    avg_new_hire_ctc: float = Field(default=60000, gt=0)
    annual_increment_pct: float = Field(default=8.0, ge=0, le=50)
    months: int = Field(default=6, ge=1, le=24)

    @field_validator("months")
    @classmethod
    def check_months(cls, v: int) -> int:
        if v < 1 or v > 24:
            raise ValueError("Forecast horizon must be between 1 and 24 months")
        return v


class AttritionRiskItem(BaseModel):
    employee_id: str
    department: str
    risk_score: float
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    primary_driver: str


class WorkforceAnalyticsResponse(BaseModel):
    total_headcount: int
    total_monthly_gross_payroll: float
    average_attendance_rate: float
    average_performance_rating: float
    department_headcount: dict[str, int]
    attrition_risks: List[AttritionRiskItem]


class MonthlyForecastPoint(BaseModel):
    month_index: int
    projected_headcount: int
    projected_monthly_payroll: float


class PayrollForecastResponse(BaseModel):
    horizon_months: int
    total_projected_spend: float
    monthly_breakdown: List[MonthlyForecastPoint]