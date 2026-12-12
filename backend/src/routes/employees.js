import { Router } from 'express';
import { store, logAudit } from '../store/memoryStore.js';
import { authorizeRoles, authorizeSelfOrRoles } from '../middleware/authRbac.js';
import { createEmployeeSchema } from '../validators/schemas.js';
import { sanitizeEmployeeRecord } from '../security/dataMasking.js';
import { hashPassword } from '../security/authService.js';

const router = Router();

router.get('/', (req, res) => {
  const sanitized = store.employees.map((emp) => sanitizeEmployeeRecord(emp, req.user));
  res.json({ data: sanitized });
});

router.get('/:id', authorizeSelfOrRoles('MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'), (req, res) => {
  const emp = store.employees.find((e) => e.id === req.params.id);
  if (!emp) return res.status(404).json({ error: 'NOT_FOUND', message: 'Employee not found' });
  res.json({ data: sanitizeEmployeeRecord(emp, req.user) });
});

router.post('/', authorizeRoles('HR_OFFICER', 'ADMIN'), (req, res) => {
  const parsed = createEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const newEmp = {
    id: `EMP-${String(store.employees.length + 1).padStart(3, '0')}`,
    status: 'ACTIVE',
    leaveBalance: 15,
    passwordHash: hashPassword('PeopleCore@2026'),
    ...parsed.data,
  };

  store.employees.push(newEmp);
  logAudit(req.user.id, 'CREATE_EMPLOYEE', newEmp.id, { role: newEmp.role });
  res.status(201).json({ data: sanitizeEmployeeRecord(newEmp, req.user) });
});

export default router;