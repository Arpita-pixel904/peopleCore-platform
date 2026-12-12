import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../../');

describe('Assessment 13: GitHub Actions CI/CD Workflow Validation', () => {
  it('1. Verifies .github/workflows/ci-cd.yml exists and defines all service jobs', () => {
    const workflowPath = path.join(rootDir, '.github/workflows/ci-cd.yml');
    assert.equal(fs.existsSync(workflowPath), true, 'Missing .github/workflows/ci-cd.yml');

    const content = fs.readFileSync(workflowPath, 'utf8');
    assert.match(content, /frontend-ci:/);
    assert.match(content, /backend-ci:/);
    assert.match(content, /analytics-ci:/);
    assert.match(content, /docker-compose-check:/);
    assert.match(content, /npm test/);
    assert.match(content, /pytest/);
  });
});