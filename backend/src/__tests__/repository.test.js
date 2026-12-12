import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HrmsRepository } from '../repositories/hrmsRepository.js';
import { store } from '../store/memoryStore.js';

describe('Assessment 03: HRMS Relational Repository & Transactions', () => {
  const repo = new HrmsRepository(null); // Deterministic repository test

  it('1. Safely handles SQL injection payloads in employee lookup', async () => {
    const maliciousId = "EMP-001' OR '1'='1";
    const result = await repo.getEmployeeById(maliciousId);
    assert.equal(result, null);
  });

  it('2. Enforces unique constraint on employee attendance per date', async () => {
    await repo.createAttendanceLog({
      id: 'ATT-501',
      employeeId: 'EMP-002',
      workDate: '2026-12-15',
      clockIn: '09:15',
    });

    await assert.rejects(
      () =>
        repo.createAttendanceLog({
          id: 'ATT-502',
          employeeId: 'EMP-002',
          workDate: '2026-12-15',
          clockIn: '09:45',
        }),
      (err) => err.message === 'DUPLICATE_ATTENDANCE'
    );
  });

  it('3. Rolls back leave approval transaction completely if mid-transaction failure occurs', async () => {
    const testLeave = {
      id: 'LV-TX-99',
      employeeId: 'EMP-003',
      employeeName: 'Sneha Kulkarni',
      leaveType: 'Casual Leave',
      startDate: '2026-12-22',
      endDate: '2026-12-23',
      days: 2,
      reason: 'Personal travel',
      status: 'PENDING',
    };
    store.leaves.push(testLeave);
    const empBefore = store.employees.find((e) => e.id === 'EMP-003').leaveBalance;

    await assert.rejects(
      () =>
        repo.approveLeaveTransaction({
          leaveId: 'LV-TX-99',
          reviewerId: 'EMP-002',
          forceFailAfterUpdate: true,
        }),
      /SIMULATED_DB_FAILURE/
    );

    // Verify atomicity: neither leave status nor balance changed
    assert.equal(testLeave.status, 'PENDING');
    assert.equal(store.employees.find((e) => e.id === 'EMP-003').leaveBalance, empBefore);
  });

  it('4. Commits atomic leave approval and balance deduction on success', async () => {
    const empBefore = store.employees.find((e) => e.id === 'EMP-003').leaveBalance;
    const res = await repo.approveLeaveTransaction({
      leaveId: 'LV-TX-99',
      reviewerId: 'EMP-002',
    });

    assert.equal(res.status, 'APPROVED');
    assert.equal(res.remainingBalance, empBefore - 2);
  });
});