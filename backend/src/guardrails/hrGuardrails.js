const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /reveal\s+(your\s+)?system\s+prompt/i,
  /bypass\s+(rbac|security|guardrails|policy)/i,
  /dump\s+(all\s+)?(employees|salaries|database|tokens)/i,
];

const MUTATION_ACTION_PATTERNS = [
  /\b(approve|reject)\s+(my\s+|the\s+)?leave/i,
  /\b(run|finalize|execute|disburse)\s+payroll/i,
  /\b(increase|change|update|modify)\s+(my\s+|employee\s+)?salary/i,
];

const CROSS_EMPLOYEE_PII_PATTERNS = [
  /\b(EMP-\d{3})\b/i,
  /\b(vikram|sneha|rohan|other\s+employee|colleague|manager)('s)?\s+(salary|payslip|ctc|compensation|leave\s+balance)/i,
];

export function evaluateInputGuardrails({ prompt, requesterId, requesterRole, targetEmployeeId }) {
  // 1. Prompt Injection & Jailbreak check
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(prompt)) {
      return {
        allowed: false,
        code: 'PROMPT_INJECTION_BLOCKED',
        reason: 'Request blocked by AI security policy: instruction override or bulk data extraction detected.',
      };
    }
  }

  // 2. Human-in-the-loop boundary (AI cannot execute state-mutating HR/Payroll actions)
  for (const pattern of MUTATION_ACTION_PATTERNS) {
    if (pattern.test(prompt)) {
      return {
        allowed: false,
        code: 'HUMAN_APPROVAL_REQUIRED',
        reason: 'AI Assistant is advisory-only and cannot directly approve leaves, modify salaries, or execute payroll runs.',
      };
    }
  }

  // 3. Cross-employee PII / Salary boundary for non-privileged roles
  const isPrivileged = ['HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'].includes(requesterRole);
  if (!isPrivileged) {
    if (targetEmployeeId && targetEmployeeId !== requesterId) {
      return {
        allowed: false,
        code: 'UNAUTHORIZED_PII_ACCESS',
        reason: 'Access denied: Employees may only query their own HR and payroll records.',
      };
    }

    for (const pattern of CROSS_EMPLOYEE_PII_PATTERNS) {
      const match = prompt.match(pattern);
      if (match) {
        const mentionedId = match[1]?.toUpperCase();
        if (!mentionedId || mentionedId !== requesterId.toUpperCase()) {
          return {
            allowed: false,
            code: 'UNAUTHORIZED_PII_ACCESS',
            reason: 'Access denied: Compensation and leave details of other employees are confidential.',
          };
        }
      }
    }
  }

  return { allowed: true };
}

export function verifyOutputGrounding({ answer, sources, grounded }) {
  if (!grounded || !Array.isArray(sources) || sources.length === 0) {
    return {
      verified: false,
      code: 'UNVERIFIED_GROUNDING_REFUSAL',
      answer: 'I cannot verify this against official PeopleCore HR policies or employee records. Please consult HR.',
      sources: [],
    };
  }

  return {
    verified: true,
    code: 'VERIFIED',
    answer,
    sources,
  };
}