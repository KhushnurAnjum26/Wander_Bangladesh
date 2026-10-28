import * as S from './AgencyOverview.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const summary = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getSummary(req.user._id), 'Overview fetched successfully'));

export const revenueStats = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getRevenueStats(req.user._id), 'Revenue stats fetched successfully'));

export const bookingStats = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getBookingStats(req.user._id, req.query.year), 'Booking stats fetched successfully'));

export const recentActivity = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getRecentActivity(req.user._id, req.query.limit), 'Recent activity fetched successfully'));
