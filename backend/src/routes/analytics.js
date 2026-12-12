import { Router } from 'express';
import { z } from 'zod';
import { authorizeRoles } from '../middleware/authRbac.js';
import { getWorkforceInsights, getPayrollProjection } from '../services/analyticsClient.js';

const router = Router();

const forecastQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(24).default(6),
  plannedHiresPerMonth: z.coerce.number().int().min(0).max(50).default(0),
  annualIncrementPct: z.coerce.number().min(0).max(50).default(8),
});

router.get(
  '/workforce',
  authorizeRoles('MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'),
  async (req, res) => {
    const forceDown = req.header('x-simulate-analytics-down') === 'true';
    const result = await getWorkforceInsights({ forceDown });
    res.json({ data: result });
  }
);

router.get(
  '/payroll-forecast',
  authorizeRoles('PAYROLL_SPECIALIST', 'HR_OFFICER', 'ADMIN'),
  async (req, res) => {
    const parsed = forecastQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }

    const forceDown = req.header('x-simulate-analytics-down') === 'true';
    const result = await getPayrollProjection({
      ...parsed.data,
      forceDown,
    });
    res.json({ data: result });
  }
);

export default router;