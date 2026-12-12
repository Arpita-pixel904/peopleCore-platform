import { verifyJwt } from '../security/authService.js';

const VALID_ROLES = ['EMPLOYEE', 'MANAGER', 'HR_OFFICER', 'PAYROLL_SPECIALIST', 'ADMIN'];

export function authenticate(req, res, next) {
  const authHeader = req.header('authorization');

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    try {
      const decoded = verifyJwt(token);
      req.user = { id: decoded.sub, role: decoded.role, email: decoded.email };
      return next();
    } catch (err) {
      return res.status(401).json({
        error: 'INVALID_TOKEN',
        message: `Authentication failed: ${err.message}`,
      });
    }
  }

  // Fallback header auth for internal service/test compatibility
  const userId = req.header('x-user-id') || 'EMP-001';
  const role = (req.header('x-user-role') || '').toUpperCase();

  if (!role || !VALID_ROLES.includes(role)) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Valid Bearer JWT token or x-user-role header is required.',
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

export function authorizeSelfOrRoles(...allowedRoles) {
  return (req, res, next) => {
    const targetId = req.params.id || req.body?.employeeId;
    const isSelf = req.user && targetId && req.user.id === targetId;
    const isAllowedRole = req.user && allowedRoles.includes(req.user.role);

    if (!isSelf && !isAllowedRole) {
      return res.status(403).json({
        error: 'OBJECT_ACCESS_DENIED',
        message: 'Access denied to another employee sensitive record.',
      });
    }
    next();
  };
}