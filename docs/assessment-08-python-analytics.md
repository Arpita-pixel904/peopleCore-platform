# Assessment 08 — Python / FastAPI Workforce Analytics & Payroll Forecasting Service

## Service Capabilities (`analytics-service/`)
- **Workforce & Attrition Analytics (`POST /api/v1/analytics/workforce`):** Computes department headcount distribution, total gross payroll, average attendance/performance metrics, and deterministic employee attrition risk scoring (`LOW`, `MEDIUM`, `HIGH`).
- **Multi-Month Payroll Forecasting (`POST /api/v1/analytics/payroll-forecast`):** Projects monthly headcount growth and cumulative payroll spend factoring in planned hiring and annualized increment rates.
- **Strict Pydantic Validation:** Rejects empty cohorts, negative salaries, or out-of-range forecast horizons with `422 Unprocessable Entity`.

## Local Execution & Testing
```bash
cd analytics-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest