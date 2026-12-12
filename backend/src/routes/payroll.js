import { Router } from 'express';
import { store, logAudit } from '../store/memoryStore.js';
import { authorizeRoles } from '../middleware/authRbac.js';
import { payrollRunSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', authorizeRoles('PAYROLL_SPECIALIST', 'HR_OFFICER', 'ADMIN'), (req, res) => {
  res.json({ data: store.payrollRuns });
});

router.post('/run', authorizeRoles('PAYROLL_SPECIALIST', 'ADMIN'), (req, res) => {
  const parsed = payrollRunSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const { month } = parsed.data;
  const existing = store.payrollRuns.find((p) => p.month === month);
  if (existing) {
    return res.status(409).json({ error: 'DUPLICATE_PAYROLL_RUN', message: `Payroll already run for ${month}` });
  }

  const payslips = store.employees.map((emp) => {
    const gross = emp.baseSalary + emp.hra + emp.allowances;
    const pfDeduction = Math.round(emp.baseSalary * 0.12);
    const taxDeduction = gross > 80000 ? Math.round(gross * 0.05) : 0;
    const totalDeductions = pfDeduction + taxDeduction;
    const netPay = gross - totalDeductions;

    return {
      employeeId: emp.id,
      employeeName: emp.name,
      month,
      gross,
      deductions: totalDeductions,
      netPay,
    };
  });

  const runRecord = {
    id: `PRUN-${store.payrollRuns.length + 1}`,
    month,
    status: 'FINALIZED',
    processedAt: new Date().toISOString(),
    totalPayout: payslips.reduce((sum, p) => sum + p.netPay, 0),
    payslips,
  };

  store.payrollRuns.push(runRecord);
  logAudit(req.user.id, 'RUN_PAYROLL', runRecord.id, { month, totalPayout: runRecord.totalPayout });
  res.status(201).json({ data: runRecord });
});

export default router;