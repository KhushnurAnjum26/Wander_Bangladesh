import * as S from './AgencyBooking.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.listBookings(req.user._id, req.query), 'Bookings fetched successfully'));

export const getOne = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getBooking(req.user._id, req.params.id), 'Booking fetched successfully'));

export const setStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.updateBookingStatus(req.user._id, req.params.id, req.body?.status), 'Booking status updated'));

export const cancel = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.cancelBooking(req.user._id, req.params.id), 'Booking cancelled'));
