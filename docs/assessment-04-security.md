# Assessment 04 — Authentication, RBAC & HR Data Security

## Security Controls Implemented
- **Credential Security (`backend/src/security/authService.js`):** Salted `scrypt` password hashing with constant-time `timingSafeEqual` verification; password hashes are stripped from all API responses.
- **JWT Authentication:** HMAC-SHA256 signed Bearer tokens with expiration (`exp`) enforcement on `/api/v1/*` protected routes.
- **RBAC & Object-Level Authorization (`backend/src/middleware/authRbac.js`):** Role enforcement (`EMPLOYEE`, `MANAGER`, `HR_OFFICER`, `PAYROLL_SPECIALIST`, `ADMIN`) plus `authorizeSelfOrRoles` to prevent horizontal privilege escalation across employee records.
- **Data Masking & Audit Trails (`backend/src/security/dataMasking.js`):** Compensation fields (`baseSalary`, `hra`, `allowances`) are masked for unauthorized viewers, and login attempts/privileged actions are recorded in `audit_logs`.