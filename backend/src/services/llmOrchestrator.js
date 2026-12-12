import { store } from '../store/memoryStore.js';

export async function generateGroundedHrResponse({ employeeId, prompt, simulateFailure = false }) {
  const employee = store.employees.find((e) => e.id === employeeId);
  if (!employee) {
    throw new Error('EMPLOYEE_NOT_FOUND');
  }

  // Simulate upstream LLM outage / timeout for fallback verification
  if (simulateFailure || process.env.AI_PROVIDER === 'offline') {
    return {
      mode: 'FALLBACK',
      answer: `AI service is temporarily unavailable. Direct HRMS record for ${employee.name}: ${employee.leaveBalance} paid leaves available; Base Salary ₹${employee.baseSalary.toLocaleString('en-IN')}.`,
      sources: ['PeopleCore Deterministic Store'],
      grounded: true,
    };
  }

  const lower = prompt.toLowerCase();
  const employeeLeaves = store.leaves.filter((l) => l.employeeId === employeeId);
  const latestPayroll = store.payrollRuns[store.payrollRuns.length - 1];

  if (lower.includes('leave') || lower.includes('holiday') || lower.includes('balance')) {
    return {
      mode: 'GROUNDED_LLM',
      answer: `${employee.name} (${employee.id}) has ${employee.leaveBalance} paid leave days remaining. Total leave requests on file: ${employeeLeaves.length}.`,
      sources: [`employees/${employee.id}`, 'leaves_ledger'],
      grounded: true,
    };
  }

  if (lower.includes('salary') || lower.includes('payroll') || lower.includes('payslip')) {
    const gross = employee.baseSalary + employee.hra + employee.allowances;
    const netInfo = latestPayroll
      ? `Latest payroll batch (${latestPayroll.month}) is ${latestPayroll.status}.`
      : 'No payroll batch finalized for the current cycle yet.';

    return {
      mode: 'GROUNDED_LLM',
      answer: `Monthly gross compensation for ${employee.name} is ₹${gross.toLocaleString('en-IN')} (Basic: ₹${employee.baseSalary.toLocaleString('en-IN')}, HRA: ₹${employee.hra.toLocaleString('en-IN')}). ${netInfo}`,
      sources: [`employees/${employee.id}`, 'payroll_runs'],
      grounded: true,
    };
  }

  return {
    mode: 'GROUNDED_LLM',
    answer: `Employee ${employee.name} is active in ${employee.department} as ${employee.designation}. Standard HR policies apply.`,
    sources: [`employees/${employee.id}`, 'hr_policy_v2.4'],
    grounded: true,
  };
}