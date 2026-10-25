import { ApiError } from '../Utils/ApiResponse.js';

// usage: authorizeRole('admin', 'agency')  — also accepts an array: authorizeRole(['admin'])
export const authorizeRole = (...roles) => {
  const allowed = roles.flat();
  return (req, res, next) =>
    allowed.includes(req.user?.role) ? next() : next(new ApiError(403, 'Forbidden for your role'));
};

// aliases teammates may use
export const authorize = authorizeRole;
export const requireRole = authorizeRole;
export const authorizeRoles = authorizeRole;
export default authorizeRole;