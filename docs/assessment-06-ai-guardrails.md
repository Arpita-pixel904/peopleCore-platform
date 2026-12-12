# Assessment 06 — AI Guardrails, Grounding & Policy Verification

## Guardrail Layers (`backend/src/guardrails/hrGuardrails.js`)
1. **Prompt Injection Defense:** Detects and blocks jailbreak attempts (`ignore previous instructions`, `reveal system prompt`, `dump all employee salaries`) before reaching the orchestrator.
2. **Cross-Employee PII & Salary Isolation:** Prevents non-privileged employees from querying another employee's ID (`EMP-xxx`) or colleague compensation/leave details via natural language.
3. **Human-in-the-Loop Action Boundary:** Blocks state-changing commands (`approve leave`, `run payroll`, `update salary`) so AI remains strictly read-only and advisory.
4. **Output Grounding Verification:** Enforces non-empty verified citations (`verifyOutputGrounding`); unsupported queries return `UNVERIFIED_GROUNDING_REFUSAL` instead of hallucinated answers.