import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../app.js';
import { HrRagEngine } from '../rag/vectorRagEngine.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(() => {
  server.close();
});

describe('Assessment 05: HR Document Ingestion & RAG Knowledge Retrieval', () => {
  it('1. Retrieves relevant policy chunk with metadata citations for general employee queries', async () => {
    const res = await fetch(`${baseUrl}/api/v1/policies/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'EMPLOYEE' },
      body: JSON.stringify({ query: 'How many sick leaves and paid leaves are allowed?' }),
    });
    assert.equal(res.status, 200);
    const { data } = await res.json();
    assert.equal(data.grounded, true);
    assert.ok(data.citations.length > 0);
    assert.equal(data.citations[0].docId, 'POL-LEAVE-2026');
  });

  it('2. Blocks unauthorized EMPLOYEE from retrieving restricted Payroll SOP chunks', async () => {
    const empRes = await fetch(`${baseUrl}/api/v1/policies/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'EMPLOYEE' },
      body: JSON.stringify({ query: 'What is the payroll cutoff and variance anomaly escalation?' }),
    });
    const empBody = await empRes.json();
    // Should not expose SOP-PAYROLL-CONF to EMPLOYEE
    const leaked = empBody.data.citations.some((c) => c.docId === 'SOP-PAYROLL-CONF');
    assert.equal(leaked, false);

    // Verify PAYROLL_SPECIALIST CAN retrieve it
    const payRes = await fetch(`${baseUrl}/api/v1/policies/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'PAYROLL_SPECIALIST' },
      body: JSON.stringify({ query: 'What is the payroll cutoff and variance anomaly escalation?' }),
    });
    const payBody = await payRes.json();
    assert.equal(payBody.data.grounded, true);
    assert.equal(payBody.data.citations[0].docId, 'SOP-PAYROLL-CONF');
  });

  it('3. Allows HR_OFFICER to ingest new policy documents and blocks EMPLOYEE ingestion', async () => {
    const forbiddenRes = await fetch(`${baseUrl}/api/v1/policies/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'EMPLOYEE' },
      body: JSON.stringify({
        docId: 'POL-WFH-2026',
        title: 'Remote Work Policy',
        content: '## Hybrid Work\nEmployees may work remotely 2 days per week with manager approval.',
      }),
    });
    assert.equal(forbiddenRes.status, 403);

    const hrRes = await fetch(`${baseUrl}/api/v1/policies/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'HR_OFFICER', 'x-user-id': 'EMP-003' },
      body: JSON.stringify({
        docId: 'POL-WFH-2026',
        title: 'Remote Work Policy',
        content: '## Hybrid Work\nEmployees may work remotely 2 days per week with manager approval.',
      }),
    });
    assert.equal(hrRes.status, 201);
  });

  it('4. Handles empty corpus or zero-match queries safely without hallucination', () => {
    const emptyEngine = new HrRagEngine();
    const res = emptyEngine.answerPolicyQuestion({ query: 'Sabbatical leave rules', userRole: 'EMPLOYEE' });
    assert.equal(res.grounded, false);
    assert.equal(res.citations.length, 0);
  });
});