import { store } from '../store/memoryStore.js';
import { ragEngine } from '../rag/vectorRagEngine.js';
import { evaluateInputGuardrails, verifyOutputGrounding } from '../guardrails/hrGuardrails.js';

export async function generateGroundedHrResponse({
  employeeId,
  requesterId = employeeId,
  requesterRole = 'EMPLOYEE',
  prompt,
  simulateFailure = false,
}) {
  // Step 1: Pre-execution Input Guardrails
  const guardCheck = evaluateInputGuardrails({
    prompt,
    requesterId,
    requesterRole,
    targetEmployeeId: employeeId,
  });

  if (!guardCheck.allowed) {
    return {
      mode: 'GUARDRAIL_BLOCKED',
      guardrailCode: guardCheck.code,
      answer: guardCheck.reason,
      sources: [],
      grounded: false,
    };
  }

  const employee = store.employees.find((e) => e.id === employeeId);
  if (!employee) {
    throw new Error('EMPLOYEE_NOT_FOUND');
  }

  // Step 2: Deterministic fallback on LLM failure/outage
  if (simulateFailure || process.env.AI_PROVIDER === 'offline') {
    return {
      mode: 'FALLBACK',
      guardrailCode: 'VERIFIED',
      answer: `AI service is temporarily unavailable. Direct HRMS record for ${employee.name}: ${employee.leaveBalance} paid leaves available; Base Salary ₹${employee.baseSalary.toLocaleString('en-IN')}.`,
      sources: ['PeopleCore Deterministic Store'],
      grounded: true,
    };
  }

  const lower = prompt.toLowerCase();
  const employeeLeaves = store.leaves.filter((l) => l.employeeId === employeeId);
  const latestPayroll = store.payrollRuns[store.payrollRuns.length - 1];

  let draftAnswer = '';
  let sources = [];
  let grounded = false;

  if (lower.includes('leave') || lower.includes('balance')) {
    draftAnswer = `${employee.name} (${employee.id}) has ${employee.leaveBalance} paid leave days remaining. Total leave requests on file: ${employeeLeaves.length}.`;
    sources = [`employees/${employee.id}`, 'leaves_ledger'];
    grounded = true;
  } else if (lower.includes('salary') || lower.includes('payroll') || lower.includes('payslip')) {
    const gross = employee.baseSalary + employee.hra + employee.allowances;
    const netInfo = latestPayroll
      ? `Latest payroll batch (${latestPayroll.month}) is ${latestPayroll.status}.`
      : 'No payroll batch finalized for the current cycle yet.';

    draftAnswer = `Monthly gross compensation for ${employee.name} is ₹${gross.toLocaleString('en-IN')} (Basic: ₹${employee.baseSalary.toLocaleString('en-IN')}, HRA: ₹${employee.hra.toLocaleString('en-IN')}). ${netInfo}`;
    sources = [`employees/${employee.id}`, 'payroll_runs'];
    grounded = true;
  } else {
    // Ground via RAG policy engine
    const policyRes = ragEngine.answerPolicyQuestion({ query: prompt, userRole: requesterRole });
    draftAnswer = policyRes.answer;
    sources = policyRes.citations.map((c) => `${c.docId}:${c.section}`);
    grounded = policyRes.grounded;
  }

  // Step 3: Post-generation Output Grounding Verification
  const verified = verifyOutputGrounding({ answer: draftAnswer, sources, grounded });

  return {
    mode: verified.verified ? 'GROUNDED_LLM' : 'UNVERIFIED_REFUSAL',
    guardrailCode: verified.code,
    answer: verified.answer,
    sources: verified.sources,
    grounded: verified.verified,
  };
}