# Assessment 01 — HRMS Frontend & AI-Assisted UX

## Implemented Features
- **Employee Self-Service:** Attendance clock-in/clock-out, leave application modal with Zod validation, payslip breakdown, and performance review viewer.
- **Role-Based UI Boundaries:** Dynamic role switcher (`EMPLOYEE`, `MANAGER`, `HR_OFFICER`, `PAYROLL_SPECIALIST`, `ADMIN`) controlling leave approval actions and payroll admin visibility.
- **Grounded AI HR Assistant:** Interactive assistant providing source-attributed leave and payroll insights, with a toggle switch demonstrating graceful fallback when AI is disabled.

## Test Coverage
- Main success path (attendance clock-in & dashboard rendering)
- Invalid input validation (blocking empty/invalid leave dates)
- Authorization boundary (hiding/showing approval controls by role)
- Failure/fallback mode (AI assistant disabled state)