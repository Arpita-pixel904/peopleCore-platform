import { Router } from 'express';
import { store, logAudit } from '../store/memoryStore.js';
import { clockInSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({ data: store.attendance });
});

router.post('/clock-in', (req, res) => {
  const parsed = clockInSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const { employeeId, date, clockIn } = parsed.data;
  const emp = store.employees.find((e) => e.id === employeeId);
  if (!emp) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'Employee does not exist' });
  }

  const duplicate = store.attendance.find((a) => a.employeeId === employeeId && a.date === date);
  if (duplicate) {
    return res.status(409).json({ error: 'DUPLICATE_ATTENDANCE', message: 'Already clocked in for this date' });
  }

  const record = {
    id: `ATT-${store.attendance.length + 101}`,
    employeeId,
    date,
    clockIn,
    clockOut: null,
    status: 'PRESENT',
  };

  store.attendance.push(record);
  logAudit(req.user.id, 'CLOCK_IN', record.id, { employeeId, date });
  res.status(201).json({ data: record });
});

export default router;