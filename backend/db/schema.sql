-- PeopleCore HRMS Relational Schema (PostgreSQL)

CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  cost_center VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shifts (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  grace_minutes INT NOT NULL DEFAULT 15
);

CREATE TABLE IF NOT EXISTS employees (
  id VARCHAR(20) PRIMARY KEY,
  department_id VARCHAR(20) NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  shift_id VARCHAR(20) NOT NULL REFERENCES shifts(id) ON DELETE RESTRICT,
  manager_id VARCHAR(20) REFERENCES employees(id) ON DELETE SET NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN ('EMPLOYEE', 'MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN')),
  designation VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ON_LEAVE', 'EXITED')),
  base_salary NUMERIC(12, 2) NOT NULL CHECK (base_salary > 0),
  hra NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (hra >= 0),
  allowances NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (allowances >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id VARCHAR(30) PRIMARY KEY,
  employee_id VARCHAR(20) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  clock_in TIME NOT NULL,
  clock_out TIME,
  status VARCHAR(20) NOT NULL DEFAULT 'PRESENT' CHECK (status IN ('PRESENT', 'HALF_DAY', 'ABSENT', 'LATE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (employee_id, work_date)
);

CREATE TABLE IF NOT EXISTS leave_balances (
  employee_id VARCHAR(20) PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,
  paid_days INT NOT NULL DEFAULT 15 CHECK (paid_days >= 0),
  sick_days INT NOT NULL DEFAULT 8 CHECK (sick_days >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id VARCHAR(30) PRIMARY KEY,
  employee_id VARCHAR(20) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type VARCHAR(30) NOT NULL CHECK (leave_type IN ('Casual Leave', 'Sick Leave', 'Earned Leave')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days INT NOT NULL CHECK (days > 0),
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  reviewed_by VARCHAR(20) REFERENCES employees(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS payroll_runs (
  id VARCHAR(30) PRIMARY KEY,
  pay_month VARCHAR(7) UNIQUE NOT NULL, -- YYYY-MM
  status VARCHAR(20) NOT NULL DEFAULT 'FINALIZED' CHECK (status IN ('DRAFT', 'FINALIZED')),
  total_payout NUMERIC(14, 2) NOT NULL DEFAULT 0,
  processed_by VARCHAR(20) REFERENCES employees(id),
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payslips (
  id VARCHAR(30) PRIMARY KEY,
  payroll_run_id VARCHAR(30) NOT NULL REFERENCES payroll_runs(id) ON DELETE CASCADE,
  employee_id VARCHAR(20) NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  gross_pay NUMERIC(12, 2) NOT NULL,
  deductions NUMERIC(12, 2) NOT NULL,
  net_pay NUMERIC(12, 2) NOT NULL,
  UNIQUE (payroll_run_id, employee_id)
);

CREATE TABLE IF NOT EXISTS performance_reviews (
  id VARCHAR(30) PRIMARY KEY,
  employee_id VARCHAR(20) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  reviewer_id VARCHAR(20) NOT NULL REFERENCES employees(id),
  review_cycle VARCHAR(30) NOT NULL,
  rating NUMERIC(2, 1) NOT NULL CHECK (rating >= 1.0 AND rating <= 5.0),
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(40) PRIMARY KEY,
  actor_id VARCHAR(20) NOT NULL,
  action VARCHAR(60) NOT NULL,
  target_id VARCHAR(40) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_employees_dept ON employees(department_id);
CREATE INDEX IF NOT EXISTS idx_attendance_emp_date ON attendance_logs(employee_id, work_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_emp_status ON leave_requests(employee_id, status);
CREATE INDEX IF NOT EXISTS idx_payslips_employee ON payslips(employee_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_time ON audit_logs(actor_id, created_at DESC);