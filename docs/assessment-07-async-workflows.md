# Assessment 07 — Asynchronous Workforce Workflows & Event Processing

## Architecture & Reliability Guarantees
- **Idempotent Event Queue (`backend/src/events/workflowQueue.js`):** Deduplicates incoming domain events (`EMPLOYEE_ONBOARDED`, `LEAVE_DECIDED`, `PAYROLL_FINALIZED`) using `idempotencyKey` so duplicate webhook/API retries never trigger double onboarding or duplicate payslip dispatches.
- **Retry Policy & Dead-Letter Queue (DLQ):** Workers retry failed handlers up to `maxRetries` (default `2`) before routing persistent failures to `dlq` with full error metadata.
- **DLQ Replay Endpoint (`POST /api/v1/workflows/dlq/:eventId/replay`):** Allows `HR_OFFICER` and `ADMIN` roles to inspect and reprocess dead-lettered workforce jobs after transient gateway outages recover.