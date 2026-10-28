// RequireApproved.js — only an approved agency may use the agency workspace
// usage: router.use(authenticate, authorizeRole('agency'), requireApproved)
import { ApiError } from '../Utils/ApiResponse.js';

const requireApproved = (req, res, next) =>
  req.user?.isApproved ? next() : next(new ApiError(403, 'Your agency account is waiting for admin approval'));

export default requireApproved;
