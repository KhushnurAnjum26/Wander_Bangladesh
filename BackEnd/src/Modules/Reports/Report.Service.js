import Report from '../../Models/Report.js';
import { ApiError } from '../../Utils/ApiResponse.js';

const TYPES = ['package', 'agency', 'review', 'user'];

export const createReport = async ({ targetType, targetId, reason }, user) => {
  if (!TYPES.includes(targetType)) throw new ApiError(400, `targetType must be one of: ${TYPES.join(', ')}`);
  if (!targetId) throw new ApiError(400, 'targetId is required');
  if (!reason || reason.trim().length < 5) throw new ApiError(400, 'Please describe the problem (min 5 characters)');

  const duplicate = await Report.findOne({ reporter: user._id, targetId, status: 'open' });
  if (duplicate) throw new ApiError(409, 'You already reported this — our team is reviewing it');

  return Report.create({ reporter: user._id, targetType, targetId, reason: reason.trim() });
};

export const getMyReports = (userId) => Report.find({ reporter: userId }).sort('-createdAt');
