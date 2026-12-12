# Assessment 03 — HRMS Relational Database Schema & Repository Layer

## Schema & Data Integrity
- **Tables (`backend/db/schema.sql`):** `departments`, `shifts`, `employees`, `attendance_logs`, `leave_balances`, `leave_requests`, `payroll_runs`, `payslips`, `performance_reviews`, and `audit_logs`.
- **Constraints & Indexes:** Foreign key integrity (`ON DELETE RESTRICT` / `CASCADE`), `CHECK` constraints on roles, salaries, ratings, and leave balances, `UNIQUE (employee_id, work_date)` on attendance, and composite indexes for query performance.
- **Repository Layer (`backend/src/repositories/hrmsRepository.js`):** Parameterized `$1, $2` queries preventing SQL injection and `BEGIN ... COMMIT / ROLLBACK` atomic transactions for leave approval + balance deduction.

## Running Schema & Tests
```bash
# Apply schema & seed on PostgreSQL
psql "$DATABASE_URL" -f backend/db/schema.sql
psql "$DATABASE_URL" -f backend/db/seed.sql

# Run backend + repository test suites
cd backend && npm install && npm test