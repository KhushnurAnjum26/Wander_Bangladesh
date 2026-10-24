// AuthorizeRole.js  — usage: authorizeRole('admin', 'agency')
import { ApiError } from '../Utils/ApiResponse.js';

const authorizeRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new ApiError(403, 'Forbidden for your role'));
export default authorizeRole;