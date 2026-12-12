import { Router } from 'express';
import { z } from 'zod';
import { store, logAudit } from '../store/memoryStore.js';
import { hashPassword, verifyPassword, signJwt } from '../security/authService.js';

const router = Router();

// Seed default hashed credentials for existing demo accounts
const DEFAULT_HASH = hashPassword('PeopleCore@2026');
store.employees.forEach((emp) => {
  if (!emp.passwordHash) {
    emp.passwordHash = DEFAULT_HASH;
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const { email, password } = parsed.data;
  const employee = store.employees.find((e) => e.email.toLowerCase() === email.toLowerCase());

  if (!employee || !verifyPassword(password, employee.passwordHash)) {
    logAudit(email, 'LOGIN_FAILED', 'AUTH', { reason: 'INVALID_CREDENTIALS' });
    return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
  }

  const token = signJwt({ sub: employee.id, role: employee.role, email: employee.email }, 3600);
  logAudit(employee.id, 'LOGIN_SUCCESS', employee.id, { role: employee.role });

  res.json({
    data: {
      accessToken: token,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
      },
    },
  });
});

export default router;