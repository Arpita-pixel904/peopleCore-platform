import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../../');

describe('Assessment 12: Docker Containerization & Multi-Service Compose Validation', () => {
  it('1. Verifies Dockerfiles and .dockerignore exist for frontend, backend, and analytics-service', () => {
    const requiredFiles = [
      'frontend/Dockerfile',
      'frontend/.dockerignore',
      'backend/Dockerfile',
      'backend/.dockerignore',
      'analytics-service/Dockerfile',
      'analytics-service/.dockerignore',
      'docker-compose.yml',
    ];

    for (const relPath of requiredFiles) {
      const fullPath = path.join(rootDir, relPath);
      assert.equal(fs.existsSync(fullPath), true, `Missing required container file: ${relPath}`);
    }
  });

  it('2. Verifies docker-compose.yml wires postgres, analytics-service, backend, and frontend with healthchecks', () => {
    const composeContent = fs.readFileSync(path.join(rootDir, 'docker-compose.yml'), 'utf8');
    assert.match(composeContent, /postgres:/);
    assert.match(composeContent, /analytics-service:/);
    assert.match(composeContent, /backend:/);
    assert.match(composeContent, /frontend:/);
    assert.match(composeContent, /healthcheck:/);
    assert.match(composeContent, /01-schema\.sql/);
  });
});