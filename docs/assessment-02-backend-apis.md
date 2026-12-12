# Assessment 02 — HRMS Backend APIs & LLM Orchestration

## Implemented Architecture
- **REST Endpoints (`/api/v1`):** Employees, Attendance clock-in, Leave submission & approvals, Payroll batch execution, Audit logs, and AI Assistance.
- **Validation & RBAC:** Strict Zod schema validation (`400` on invalid input), header-based authentication (`401`), and role-based access control (`403` when `EMPLOYEE` attempts manager/payroll actions).
- **Business Rules:** Leave approval automatically deducts employee leave balance; duplicate attendance logs and duplicate monthly payroll runs return `409 Conflict`.
- **Grounded LLM Orchestrator:** Grounds answers in live employee records with source attribution and automatic deterministic fallback when the AI provider is offline.

## Test Verification
Run `cd backend && npm install && npm test` to execute all 6 integration tests covering auth, RBAC boundaries, validation errors, state transitions, payroll math, and AI fallback.