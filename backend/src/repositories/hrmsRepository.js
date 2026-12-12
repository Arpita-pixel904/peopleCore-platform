import { getPool } from '../db/pool.js';
import { store, logAudit } from '../store/memoryStore.js';

export class HrmsRepository {
  constructor(dbPool = getPool()) {
    this.pool = dbPool;
  }

  isPostgres() {
    return Boolean(this.pool);
  }

  // Parameterized query preventing SQL injection
  async getEmployeeById(employeeId) {
    if (this.isPostgres()) {
      const { rows } = await this.pool.query(
        `SELECT e.id, e.name, e.email, e.role, e.designation, e.status,
                e.base_salary AS "baseSalary", e.hra, e.allowances,
                d.name AS department, COALESCE(lb.paid_days, 0) AS "leaveBalance"
         FROM employees e
         JOIN departments d ON e.department_id = d.id
         LEFT JOIN leave_balances lb ON e.id = lb.employee_id
         WHERE e.id = $1`,
        [employeeId]
      );
      return rows[0] || null;
    }

    return store.employees.find((e) => e.id === employeeId) || null;
  }

  async createAttendanceLog({ id, employeeId, workDate, clockIn }) {
    if (this.isPostgres()) {
      const { rows } = await this.pool.query(
        `INSERT INTO attendance_logs (id, employee_id, work_date, clock_in, status)
         VALUES ($1, $2, $3, $4, 'PRESENT')
         RETURNING id, employee_id AS "employeeId", work_date AS date, clock_in AS "clockIn", status`,
        [id, employeeId, workDate, clockIn]
      );
      return rows[0];
    }

    const exists = store.attendance.find((a) => a.employeeId === employeeId && a.date === workDate);
    if (exists) {
      const err = new Error('DUPLICATE_ATTENDANCE');
      err.code = '23505';
      throw err;
    }

    const record = { id, employeeId, date: workDate, clockIn, clockOut: null, status: 'PRESENT' };
    store.attendance.push(record);
    return record;
  }

  // Atomic transaction: approve leave AND deduct leave_balance together (or rollback on failure)
  async approveLeaveTransaction({ leaveId, reviewerId, forceFailAfterUpdate = false }) {
    if (this.isPostgres()) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');

        const leaveRes = await client.query(
          `SELECT id, employee_id, days, status FROM leave_requests WHERE id = $1 FOR UPDATE`,
          [leaveId]
        );
        const leave = leaveRes.rows[0];
        if (!leave) throw new Error('LEAVE_NOT_FOUND');
        if (leave.status !== 'PENDING') throw new Error('INVALID_STATE_TRANSITION');

        const balRes = await client.query(
          `SELECT paid_days FROM leave_balances WHERE employee_id = $1 FOR UPDATE`,
          [leave.employee_id]
        );
        const currentDays = balRes.rows[0]?.paid_days ?? 0;
        if (currentDays < leave.days) throw new Error('INSUFFICIENT_BALANCE');

        await client.query(
          `UPDATE leave_requests SET status = 'APPROVED', reviewed_by = $1 WHERE id = $2`,
          [reviewerId, leaveId]
        );

        if (forceFailAfterUpdate) {
          throw new Error('SIMULATED_DB_FAILURE');
        }

        await client.query(
          `UPDATE leave_balances SET paid_days = paid_days - $1, updated_at = NOW() WHERE employee_id = $2`,
          [leave.days, leave.employee_id]
        );

        await client.query('COMMIT');
        return { id: leaveId, status: 'APPROVED', remainingBalance: currentDays - leave.days };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    // Atomic rollback simulation for in-memory repository
    const leave = store.leaves.find((l) => l.id === leaveId);
    if (!leave) throw new Error('LEAVE_NOT_FOUND');
    if (leave.status !== 'PENDING') throw new Error('INVALID_STATE_TRANSITION');

    const emp = store.employees.find((e) => e.id === leave.employeeId);
    if (!emp || emp.leaveBalance < leave.days) throw new Error('INSUFFICIENT_BALANCE');

    const prevStatus = leave.status;
    const prevBalance = emp.leaveBalance;

    try {
      leave.status = 'APPROVED';
      if (forceFailAfterUpdate) {
        throw new Error('SIMULATED_DB_FAILURE');
      }
      emp.leaveBalance -= leave.days;
      logAudit(reviewerId, 'TX_APPROVE_LEAVE', leaveId, { deducted: leave.days });
      return { id: leaveId, status: 'APPROVED', remainingBalance: emp.leaveBalance };
    } catch (err) {
      // Rollback state on error
      leave.status = prevStatus;
      emp.leaveBalance = prevBalance;
      throw err;
    }
  }
}