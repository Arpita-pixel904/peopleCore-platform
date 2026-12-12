import { Router } from 'express';
import { z } from 'zod';
import { authorizeRoles } from '../middleware/authRbac.js';
import { workflowQueue } from '../events/workflowQueue.js';

const router = Router();

const publishEventSchema = z.object({
  eventId: z.string().min(3),
  eventType: z.enum(['EMPLOYEE_ONBOARDED', 'LEAVE_DECIDED', 'PAYROLL_FINALIZED']),
  idempotencyKey: z.string().optional(),
  payload: z.record(z.any()),
});

router.get('/status', authorizeRoles('HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'), (req, res) => {
  res.json({
    data: {
      queued: workflowQueue.queue.length,
      completed: workflowQueue.completedJobs.length,
      dlqCount: workflowQueue.dlq.length,
      dlq: workflowQueue.dlq,
    },
  });
});

router.post('/events', authorizeRoles('MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'), async (req, res) => {
  const parsed = publishEventSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const enqueueRes = workflowQueue.enqueue(parsed.data);
  if (enqueueRes.duplicate) {
    return res.status(200).json({ data: enqueueRes });
  }

  const processed = await workflowQueue.drainAll();
  res.status(202).json({
    data: {
      enqueued: true,
      processed,
    },
  });
});

router.post('/dlq/:eventId/replay', authorizeRoles('HR_OFFICER', 'ADMIN'), async (req, res) => {
  const requeued = workflowQueue.replayDlqJob(req.params.eventId);
  if (!requeued) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'DLQ event not found' });
  }

  // Clear simulated failure flag on manual replay
  if (requeued.payload?.simulateTransientFailure) {
    requeued.payload.simulateTransientFailure = false;
  }

  const processed = await workflowQueue.drainAll();
  res.json({ data: { replayed: true, processed } });
});

export default router;