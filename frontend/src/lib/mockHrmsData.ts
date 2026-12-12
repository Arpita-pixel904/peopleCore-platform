export type Role = 'EMPLOYEE' | 'MANAGER' | 'HR_OFFICER' | 'PAYROLL_SPECIALIST' | 'ADMIN';

export interface LeaveRequest {
  id: string;
  employeeName: string;
  department: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Earned Leave';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface Payslip {
  month: string;
  basic: number;
  hra: number;
  allowances: number;
  deductions: number;
  netPay: number;
  status: 'PAID' | 'PROCESSED';
}

export const INITIAL_LEAVES: LeaveRequest[] = [
  {
    id: 'LV-101',
    employeeName: 'Aarav Sharma',
    department: 'Engineering',
    leaveType: 'Casual Leave',
    startDate: '2026-12-18',
    endDate: '2026-12-19',
    days: 2,
    reason: 'Family wedding in Jaipur',
    status: 'PENDING',
  },
  {
    id: 'LV-102',
    employeeName: 'Priya Nair',
    department: 'Product',
    leaveType: 'Sick Leave',
    startDate: '2026-12-10',
    endDate: '2026-12-10',
    days: 1,
    reason: 'Viral fever recovery',
    status: 'APPROVED',
  },
];

export const SAMPLE_PAYSLIPS: Payslip[] = [
  {
    month: 'November 2026',
    basic: 55000,
    hra: 22000,
    allowances: 13000,
    deductions: 6800,
    netPay: 83200,
    status: 'PAID',
  },
  {
    month: 'October 2026',
    basic: 55000,
    hra: 22000,
    allowances: 13000,
    deductions: 6800,
    netPay: 83200,
    status: 'PAID',
  },
];

export const PERFORMANCE_REVIEWS = [
  { id: 'PR-01', cycle: 'H2 2026', rating: '4.5 / 5', reviewer: 'Vikram Desai', remarks: 'Strong delivery on core platform APIs.' },
];