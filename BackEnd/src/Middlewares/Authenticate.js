import jwt from 'jsonwebtoken';
import User from '../Models/User.js';
import { ApiError } from '../Utils/ApiResponse.js';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw new ApiError(401, 'Not logged in');
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user) throw new ApiError(401, 'User not found');
    if (req.user.isBlocked) throw new ApiError(403, 'Your account has been blocked');
    next();
  } catch (err) {
    next(err.status ? err : new ApiError(401, 'Invalid or expired token'));
  }
};

export const protect = authenticate; // alias
export default authenticate;