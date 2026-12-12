import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../app.js';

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

describe('Assessment 07: Asynchronous Workforce Workflows & Event Processing', () => {
  it('1. Processes EMPLOYEE_ONBOARDED event and generates onboarding checklist tasks', async () => {
    const res = await fetch(`${baseUrl}/api/v1/workflows/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'HR_OFFICER', 'x-user-id': 'EMP-003' },
      body: JSON.stringify({
        eventId: 'EVT-ONB-001',
        eventType: 'EMPLOYEE_ONBOARDED',
        idempotencyKey: 'onboard-emp-005',
        payload: { employeeId: 'EMP-005' },
      }),
    });
    assert.equal(res.status, 202);
    const { data } = await res.json();
    assert.equal(data.processed[0].status, 'COMPLETED');
    assert.equal(data.processed[0].output.checklistCreated, true);
  });

  it('2. Deduplicates repeated events using idempotencyKey', async () => {
    const res = await fetch(`${baseUrl}/api/v1/workflows/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'HR_OFFICER', 'x-user-id': 'EMP-003' },
      body: JSON.stringify({
        eventId: 'EVT-ONB-001-RETRY',
        eventType: 'EMPLOYEE_ONBOARDED',
        idempotencyKey: 'onboard-emp-005',
        payload: { employeeId: 'EMP-005' },
      }),
    });
    assert.equal(res.status, 200);
    const { data } = await res.json();
    assert.equal(data.duplicate, true);
    assert.equal(data.enqueued, false);
  });

  it('3. Retries failing jobs up to maxRetries, moves to DLQ, and supports manual replay', async () => {
    const failRes = await fetch(`${baseUrl}/api/v1/workflows/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'MANAGER', 'x-user-id': 'EMP-002' },
      body: JSON.stringify({
        eventId: 'EVT-FAIL-99',
        eventType: 'LEAVE_DECIDED',
        payload: { employeeId: 'EMP-001', decision: 'APPROVED', simulateTransientFailure: true },
      }),
    });
    assert.equal(failRes.status, 202);
    const failBody = await failRes.json();
    assert.equal(failBody.data.processed[0].status, 'DEAD_LETTER');
    assert.equal(failBody.data.processed[0].attempts, 3); // 1 initial + 2 retries

    // Replay from DLQ
    const replayRes = await fetch(`${baseUrl}/api/v1/workflows/dlq/EVT-FAIL-99/replay`, {
      method: 'POST',
      headers: { 'x-user-role': 'HR_OFFICER', 'x-user-id': 'EMP-003' },
    });
    assert.equal(replayRes.status, 200);
    const replayBody = await replayRes.json();
    assert.equal(replayBody.data.processed[0].status, 'COMPLETED');
  });
});