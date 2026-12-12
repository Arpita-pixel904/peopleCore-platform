import { Router } from 'express';
import { aiQuerySchema } from '../validators/schemas.js';
import { generateGroundedHrResponse } from '../services/llmOrchestrator.js';
import { logAudit } from '../store/memoryStore.js';
import { telemetry } from '../observability/telemetry.js';

const router = Router();

router.post('/assist', async (req, res) => {
  const parsed = aiQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const simulateFailure = req.header('x-simulate-ai-failure') === 'true';
  const start = performance.now();

  try {
    const result = await generateGroundedHrResponse({
      employeeId: parsed.data.employeeId,
      requesterId: req.user.id,
      requesterRole: req.user.role,
      prompt: parsed.data.prompt,
      simulateFailure,
    });

    const latencyMs = performance.now() - start;
    telemetry.recordAiEvaluation({
      query: parsed.data.prompt,
      grounded: result.grounded,
      guardrailCode: result.guardrailCode || 'VERIFIED',
      latencyMs,
    });

    if (result.mode === 'GUARDRAIL_BLOCKED') {
      logAudit(req.user.id, 'AI_GUARDRAIL_TRIGGERED', parsed.data.employeeId, {
        code: result.guardrailCode,
      });
    }

    res.json({ data: result });
  } catch (err) {
    if (err.message === 'EMPLOYEE_NOT_FOUND') {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Employee record not found for AI grounding' });
    }
    res.status(500).json({ error: 'AI_ORCHESTRATION_ERROR', message: 'Unexpected AI failure' });
  }
});

export default router;