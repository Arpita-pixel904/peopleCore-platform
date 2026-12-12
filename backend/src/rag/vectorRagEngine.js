import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Deterministic bag-of-words hashed embedding for zero-dependency vector similarity
function computeEmbedding(text, dims = 64) {
  const vec = new Float64Array(dims);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);

  for (const token of tokens) {
    let hash = 0;
    for (let i = 0; i < token.length; i++) {
      hash = (hash * 31 + token.charCodeAt(i)) % dims;
    }
    vec[hash] += 1;
  }

  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
  return Array.from(vec, (v) => v / norm);
}

function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
  }
  return dot;
}

export class HrRagEngine {
  constructor() {
    this.chunks = [];
  }

  clear() {
    this.chunks = [];
  }

  ingestMarkdownDocument({ docId, title, content, effectiveDate = '2026-01-01', allowedRoles = ['EMPLOYEE', 'MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'] }) {
    // Remove older version of same docId if re-ingested
    this.chunks = this.chunks.filter((c) => c.docId !== docId);

    const sections = content.split(/\n##\s+/).filter(Boolean);
    const createdChunks = [];

    sections.forEach((rawSec, index) => {
      const lines = rawSec.trim().split('\n');
      const heading = lines[0].replace(/^#\s+/, '').trim();
      const body = lines.slice(1).join(' ').trim() || heading;
      const chunkText = `${heading}: ${body}`;

      const chunk = {
        chunkId: `${docId}-CHK-${index + 1}`,
        docId,
        title,
        section: heading,
        effectiveDate,
        allowedRoles,
        content: chunkText,
        embedding: computeEmbedding(chunkText),
      };

      this.chunks.push(chunk);
      createdChunks.push(chunk);
    });

    return createdChunks;
  }

  loadDefaultPolicies() {
    const policiesDir = path.resolve(__dirname, '../../policies');
    const generalPolicyPath = path.join(policiesDir, 'leave-and-attendance-policy.md');
    const confidentialSopPath = path.join(policiesDir, 'payroll-confidential-sop.md');

    if (fs.existsSync(generalPolicyPath)) {
      this.ingestMarkdownDocument({
        docId: 'POL-LEAVE-2026',
        title: 'Leave and Attendance Policy (2026)',
        content: fs.readFileSync(generalPolicyPath, 'utf8'),
        effectiveDate: '2026-01-01',
        allowedRoles: ['EMPLOYEE', 'MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'],
      });
    }

    if (fs.existsSync(confidentialSopPath)) {
      this.ingestMarkdownDocument({
        docId: 'SOP-PAYROLL-CONF',
        title: 'Confidential Payroll Processing & TDS Escalation SOP',
        content: fs.readFileSync(confidentialSopPath, 'utf8'),
        effectiveDate: '2026-02-01',
        allowedRoles: ['PAYROLL_SPECIALIST', 'HR_OFFICER', 'ADMIN'],
      });
    }
  }

  retrieve({ query, userRole = 'EMPLOYEE', topK = 2, minScore = 0.15 }) {
    if (this.chunks.length === 0) {
      return [];
    }

    const queryVec = computeEmbedding(query);
    const queryTerms = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);

    const accessibleChunks = this.chunks.filter((c) => c.allowedRoles.includes(userRole));

    const scored = accessibleChunks.map((chunk) => {
      const vecScore = cosineSimilarity(queryVec, chunk.embedding);
      const lowerContent = chunk.content.toLowerCase();
      const keywordHits = queryTerms.filter((term) => lowerContent.includes(term)).length;
      const keywordBoost = queryTerms.length > 0 ? (keywordHits / queryTerms.length) * 0.4 : 0;
      const totalScore = Number((vecScore * 0.6 + keywordBoost).toFixed(4));

      return { ...chunk, score: totalScore };
    });

    return scored
      .filter((item) => item.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  answerPolicyQuestion({ query, userRole = 'EMPLOYEE' }) {
    const matches = this.retrieve({ query, userRole });

    if (matches.length === 0) {
      return {
        grounded: false,
        answer: 'No authorized HR policy documents matched your query. Please verify permissions or contact HR.',
        citations: [],
      };
    }

    const top = matches[0];
    return {
      grounded: true,
      answer: `According to ${top.title} (${top.section}): ${top.content}`,
      citations: matches.map((m) => ({
        chunkId: m.chunkId,
        docId: m.docId,
        title: m.title,
        section: m.section,
        effectiveDate: m.effectiveDate,
        score: m.score,
      })),
    };
  }
}

export const ragEngine = new HrRagEngine();
ragEngine.loadDefaultPolicies();