# Assessment 09 — Backend-to-Python Service Integration & Resilience

## Integration & Fault Tolerance Architecture
- **Resilient HTTP Client (`backend/src/services/analyticsClient.js`):** Connects the Node.js/Express backend to the Python/FastAPI `analytics-service` using `AbortController` timeouts (`ANALYTICS_TIMEOUT_MS`) and automatic retry logic.
- **Graceful Degraded Fallback:** If the Python microservice is unreachable, times out, or returns a 5xx error, the backend seamlessly degrades to a local deterministic baseline calculation (`DEGRADED_FALLBACK`) instead of failing user requests.
- **Role-Protected Gateway Routes (`backend/src/routes/analytics.js`):** Restricts workforce analytics to `MANAGER`, `HR_OFFICER`, `PAYROLL_SPECIALIST`, and `ADMIN`, and payroll forecasting to `PAYROLL_SPECIALIST`, `HR_OFFICER`, and `ADMIN`.