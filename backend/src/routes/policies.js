import { Router } from 'express';
import { z } from 'zod';
import { authorizeRoles } from '../middleware/authRbac.js';
import { ragEngine } from '../rag/vectorRagEngine.js';
import { logAudit } from '../store/memoryStore.js';

const router = Router();

const ingestSchema = z.object({
  docId: z.string().min(3),
  title: z.string().min(3),
  content: z.string().min(10),
  effectiveDate: z.string().default('2026-01-01'),
  allowedRoles: z.array(z.string()).optional(),
});

const searchSchema = z.object({
  query: z.string().min(2),
});

router.post('/ingest', authorizeRoles('HR_OFFICER', 'ADMIN'), (req, res) => {
  const parsed = ingestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const chunks = ragEngine.ingestMarkdownDocument(parsed.data);
  logAudit(req.user.id, 'INGEST_POLICY_DOC', parsed.data.docId, { chunkCount: chunks.length });
  res.status(201).json({
    data: {
      docId: parsed.data.docId,
      chunksIndexed: chunks.length,
    },
  });
});

router.post('/ask', (req, res) => {
  const parsed = searchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const result = ragEngine.answerPolicyQuestion({
    query: parsed.data.query,
    userRole: req.user.role,
  });

  res.json({ data: result });
});

export default router;