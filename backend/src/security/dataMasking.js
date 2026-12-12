export function sanitizeEmployeeRecord(employee, requester) {
  const isPrivileged = ['HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'].includes(requester.role);
  const isSelf = requester.id === employee.id;

  // Never expose password hashes
  const { passwordHash, ...safeBase } = employee;

  if (isPrivileged || isSelf) {
    return safeBase;
  }

  // Mask sensitive compensation details for peers/non-privileged viewers
  return {
    ...safeBase,
    baseSalary: '***MASKED***',
    hra: '***MASKED***',
    allowances: '***MASKED***',
  };
}