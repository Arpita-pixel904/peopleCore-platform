import { Router } from 'express';
import { store, logAudit } from '../store/memoryStore.js';
import { authorizeRoles } from '../middleware/authRbac.js';
import { createLeaveSchema, leaveDecisionSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({ data: store.leaves });
});

router.post('/', (req, res) => {
  const parsed = createLeaveSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const { employeeId, leaveType, startDate, endDate, reason } = parsed.data;
  const emp = store.employees.find((e) => e.id === employeeId);
  if (!emp) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Employee not found' });
  }

  if (new Date(endDate) < new Date(startDate)) {
    return res.status(400).json({ error: 'INVALID_DATE_RANGE', message: 'End date cannot precede start date' });
  }

  const diffMs = Math.abs(new Date(endDate).getTime() - new Date(startDate).getTime());
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1;

  if (emp.leaveBalance < days) {
    return res.status(400).json({ error: 'INSUFFICIENT_BALANCE', message: 'Requested days exceed available leave balance' });
  }

  const leave = {
    id: `LV-${store.leaves.length + 101}`,
    employeeId,
    employeeName: emp.name,
    leaveType,
    startDate,
    endDate,
    days,
    reason,
    status: 'PENDING',
  };

  store.leaves.push(leave);
  logAudit(req.user.id, 'APPLY_LEAVE', leave.id, { days });
  res.status(201).json({ data: leave });
});

router.patch('/:id/decision', authorizeRoles('MANAGER', 'HR_OFFICER', 'ADMIN'), (req, res) => {
  const parsed = leaveDecisionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const leave = store.leaves.find((l) => l.id === req.params.id);
  if (!leave) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Leave request not found' });
  }

  if (leave.status !== 'PENDING') {
    return res.status(409).json({ error: 'INVALID_STATE_TRANSITION', message: 'Leave request already processed' });
  }

  leave.status = parsed.data.decision;
  if (parsed.data.decision === 'APPROVED') {
    const emp = store.employees.find((e) => e.id === leave.employeeId);
    if (emp) {
      emp.leaveBalance = Math.max(0, emp.leaveBalance - leave.days);
    }
  }

  logAudit(req.user.id, 'LEAVE_DECISION', leave.id, { decision: leave.status });
  res.json({ data: leave });
});

export default router;