import { Router } from 'express';
import { aiQuerySchema } from '../validators/schemas.js';
import { generateGroundedHrResponse } from '../services/llmOrchestrator.js';

const router = Router();

router.post('/assist', async (req, res) => {
  const parsed = aiQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const simulateFailure = req.header('x-simulate-ai-failure') === 'true';

  try {
    const result = await generateGroundedHrResponse({
      employeeId: parsed.data.employeeId,
      prompt: parsed.data.prompt,
      simulateFailure,
    });
    res.json({ data: result });
  } catch (err) {
    if (err.message === 'EMPLOYEE_NOT_FOUND') {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Employee record not found for AI grounding' });
    }
    res.status(500).json({ error: 'AI_ORCHESTRATION_ERROR', message: 'Unexpected AI failure' });
  }
});

export default router;