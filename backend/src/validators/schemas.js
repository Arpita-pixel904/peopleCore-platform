import { z } from 'zod';

export const createEmployeeSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  role: z.enum(['EMPLOYEE', 'MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN']).default('EMPLOYEE'),
  department: z.string().min(2),
  designation: z.string().min(2),
  baseSalary: z.number().positive(),
  hra: z.number().nonnegative().default(0),
  allowances: z.number().nonnegative().default(0),
});

export const clockInSchema = z.object({
  employeeId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  clockIn: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:MM'),
});

export const createLeaveSchema = z.object({
  employeeId: z.string().min(1),
  leaveType: z.enum(['Casual Leave', 'Sick Leave', 'Earned Leave']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().min(5),
});

export const leaveDecisionSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().optional(),
});

export const payrollRunSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'),
});

export const aiQuerySchema = z.object({
  employeeId: z.string().min(1),
  prompt: z.string().min(3).max(500),
});