import * as S from './AgencyAnalytics.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';


export const revenue = asyncHandler(async (req, res) => sendSuccess(res, await S.getRevenue(req.user._id, req.query)));
export const bookingTrends = asyncHandler(async (req, res) => sendSuccess(res, await S.getBookingTrends(req.user._id, req.query)));
export const customers = asyncHandler(async (req, res) => sendSuccess(res, await S.getCustomerAnalytics(req.user._id)));
