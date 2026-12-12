import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../../');

describe('Assessment 14: Production Cloud Deployment Config (Vercel & Render)', () => {
  it('1. Verifies frontend/vercel.json is valid JSON with security headers', () => {
    const vercelPath = path.join(rootDir, 'frontend/vercel.json');
    assert.equal(fs.existsSync(vercelPath), true, 'Missing frontend/vercel.json');

    const parsed = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
    assert.equal(parsed.framework, 'nextjs');
    assert.ok(Array.isArray(parsed.headers));
  });

  it('2. Verifies render.yaml defines managed PostgreSQL, FastAPI analytics, and Express backend', () => {
    const renderPath = path.join(rootDir, 'render.yaml');
    assert.equal(fs.existsSync(renderPath), true, 'Missing root render.yaml');

    const content = fs.readFileSync(renderPath, 'utf8');
    assert.match(content, /name: peoplecore-db/);
    assert.match(content, /name: peoplecore-analytics/);
    assert.match(content, /name: peoplecore-backend/);
    assert.match(content, /healthCheckPath: \/health/);
    assert.match(content, /JWT_SECRET/);
  });
});