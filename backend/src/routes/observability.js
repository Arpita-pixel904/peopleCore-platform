import { Router } from 'express';
import { authorizeRoles } from '../middleware/authRbac.js';
import { telemetry } from '../observability/telemetry.js';

const router = Router();

router.get('/metrics', authorizeRoles('HR_OFFICER', 'ADMIN'), (req, res) => {
  res.json({
    data: telemetry.getSnapshot(),
  });
});

router.get('/logs', authorizeRoles('HR_OFFICER', 'ADMIN'), (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  res.json({
    data: telemetry.structuredLogs.slice(-limit),
  });
});

export default router;