import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../app.js';
import { signJwt } from '../security/authService.js';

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

describe('Assessment 04: Authentication, RBAC & HR Data Security', () => {
  it('1. Rejects login with wrong password and returns 401', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'arpita.gupta@peoplecore.in', password: 'WrongPassword123' }),
    });
    assert.equal(res.status, 401);
  });

  it('2. Issues valid Bearer JWT upon successful login and grants access to own profile', async () => {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'arpita.gupta@peoplecore.in', password: 'PeopleCore@2026' }),
    });
    assert.equal(loginRes.status, 200);
    const { data } = await loginRes.json();
    assert.ok(data.accessToken);

    const profileRes = await fetch(`${baseUrl}/api/v1/employees/EMP-001`, {
      headers: { Authorization: `Bearer ${data.accessToken}` },
    });
    assert.equal(profileRes.status, 200);
    const profile = await profileRes.json();
    assert.equal(profile.data.baseSalary, 55000);
    assert.equal(profile.data.passwordHash, undefined);
  });

  it('3. Blocks horizontal privilege escalation (EMP-001 cannot view EMP-002 record directly)', async () => {
    const empToken = signJwt({ sub: 'EMP-001', role: 'EMPLOYEE', email: 'arpita.gupta@peoplecore.in' }, 3600);
    const res = await fetch(`${baseUrl}/api/v1/employees/EMP-002`, {
      headers: { Authorization: `Bearer ${empToken}` },
    });
    assert.equal(res.status, 403);
  });

  it('4. Masks peer salary fields in directory listing for non-privileged roles', async () => {
    const empToken = signJwt({ sub: 'EMP-001', role: 'EMPLOYEE', email: 'arpita.gupta@peoplecore.in' }, 3600);
    const res = await fetch(`${baseUrl}/api/v1/employees`, {
      headers: { Authorization: `Bearer ${empToken}` },
    });
    assert.equal(res.status, 200);
    const { data } = await res.json();
    const self = data.find((e) => e.id === 'EMP-001');
    const peer = data.find((e) => e.id === 'EMP-002');
    assert.equal(self.baseSalary, 55000);
    assert.equal(peer.baseSalary, '***MASKED***');
  });

  it('5. Rejects tampered or expired JWT tokens with 401', async () => {
    const expiredToken = signJwt({ sub: 'EMP-001', role: 'ADMIN' }, -10);
    const res = await fetch(`${baseUrl}/api/v1/employees`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(res.status, 401);
  });
});