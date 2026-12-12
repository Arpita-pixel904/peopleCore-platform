-- PeopleCore Seed Data
INSERT INTO departments (id, name, cost_center) VALUES
  ('DEPT-ENG', 'Engineering', 'CC-100'),
  ('DEPT-HR', 'Human Resources', 'CC-200'),
  ('DEPT-FIN', 'Finance', 'CC-300')
ON CONFLICT (id) DO NOTHING;

INSERT INTO shifts (id, name, start_time, end_time, grace_minutes) VALUES
  ('SHF-GEN', 'General Day Shift', '09:30', '18:30', 15)
ON CONFLICT (id) DO NOTHING;

INSERT INTO employees (id, department_id, shift_id, manager_id, name, email, role, designation, base_salary, hra, allowances) VALUES
  ('EMP-002', 'DEPT-ENG', 'SHF-GEN', NULL, 'Vikram Desai', 'vikram.desai@peoplecore.in', 'MANAGER', 'Engineering Manager', 95000, 38000, 22000),
  ('EMP-001', 'DEPT-ENG', 'SHF-GEN', 'EMP-002', 'Arpita Gupta', 'arpita.gupta@peoplecore.in', 'EMPLOYEE', 'Software Engineer', 55000, 22000, 13000),
  ('EMP-003', 'DEPT-HR', 'SHF-GEN', NULL, 'Sneha Kulkarni', 'sneha.kulkarni@peoplecore.in', 'HR_OFFICER', 'Senior HR Officer', 65000, 26000, 14000),
  ('EMP-004', 'DEPT-FIN', 'SHF-GEN', NULL, 'Rohan Joshi', 'rohan.joshi@peoplecore.in', 'PAYROLL_SPECIALIST', 'Payroll Lead', 70000, 28000, 15000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO leave_balances (employee_id, paid_days, sick_days) VALUES
  ('EMP-001', 14, 8),
  ('EMP-002', 18, 8),
  ('EMP-003', 16, 8),
  ('EMP-004', 15, 8)
ON CONFLICT (employee_id) DO NOTHING;