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

describe('Assessment 02: PeopleCore Backend APIs & LLM Orchestration', () => {
  it('1. Rejects unauthenticated requests without x-user-role header', async () => {
    const res = await fetch(`${baseUrl}/api/v1/employees`);
    assert.equal(res.status, 401);
  });

  it('2. Blocks EMPLOYEE role from approving leaves (RBAC authorization boundary)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/leaves/LV-101/decision`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'EMPLOYEE', 'x-user-id': 'EMP-001' },
      body: JSON.stringify({ decision: 'APPROVED' }),
    });
    assert.equal(res.status, 403);
  });

  it('3. Allows MANAGER to approve pending leave and updates employee leave balance', async () => {
    const res = await fetch(`${baseUrl}/api/v1/leaves/LV-101/decision`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'MANAGER', 'x-user-id': 'EMP-002' },
      body: JSON.stringify({ decision: 'APPROVED' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.status, 'APPROVED');

    // Verify balance deducted (14 - 2 = 12)
    const empRes = await fetch(`${baseUrl}/api/v1/employees/EMP-001`, {
      headers: { 'x-user-role': 'EMPLOYEE' },
    });
    const empBody = await empRes.json();
    assert.equal(empBody.data.leaveBalance, 12);
  });

  it('4. Rejects invalid attendance payload with 400 validation error', async () => {
    const res = await fetch(`${baseUrl}/api/v1/attendance/clock-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'EMPLOYEE' },
      body: JSON.stringify({ employeeId: 'EMP-001', date: 'invalid-date', clockIn: '99:99' }),
    });
    assert.equal(res.status, 400);
  });

  it('5. Runs payroll batch for PAYROLL_SPECIALIST and blocks duplicate month runs', async () => {
    const res = await fetch(`${baseUrl}/api/v1/payroll/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'PAYROLL_SPECIALIST', 'x-user-id': 'EMP-004' },
      body: JSON.stringify({ month: '2026-12' }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.data.payslips.length, 4);

    // Duplicate run check
    const dupRes = await fetch(`${baseUrl}/api/v1/payroll/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'PAYROLL_SPECIALIST' },
      body: JSON.stringify({ month: '2026-12' }),
    });
    assert.equal(dupRes.status, 409);
  });

  it('6. Returns grounded AI response and gracefully falls back when AI fails', async () => {
    const okRes = await fetch(`${baseUrl}/api/v1/ai/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'EMPLOYEE' },
      body: JSON.stringify({ employeeId: 'EMP-001', prompt: 'What is my leave balance?' }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.data.grounded, true);
    assert.match(okBody.data.answer, /12 paid leave days/);

    // Simulated LLM failure
    const fallbackRes = await fetch(`${baseUrl}/api/v1/ai/assist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'EMPLOYEE',
        'x-simulate-ai-failure': 'true',
      },
      body: JSON.stringify({ employeeId: 'EMP-001', prompt: 'What is my leave balance?' }),
    });
    assert.equal(fallbackRes.status, 200);
    const fbBody = await fallbackRes.json();
    assert.equal(fbBody.data.mode, 'FALLBACK');
  });
});