const VALID_ROLES = ['EMPLOYEE', 'MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'];

export function authenticate(req, res, next) {
  const userId = req.header('x-user-id') || 'EMP-001';
  const role = (req.header('x-user-role') || '').toUpperCase();

  if (!role || !VALID_ROLES.includes(role)) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Valid x-user-role header is required.',
    });
  }

  req.user = { id: userId, role };
  next();
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: `Role ${req.user?.role || 'UNKNOWN'} is not permitted to perform this action.`,
      });
    }
    next();
  };
}