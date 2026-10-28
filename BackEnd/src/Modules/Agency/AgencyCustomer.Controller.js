import * as S from './AgencyCustomer.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.listCustomers(req.user._id, req.query), 'Customers fetched successfully'));

export const getOne = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getCustomer(req.user._id, req.params.id), 'Customer fetched successfully'));

export const bookings = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getCustomerBookings(req.user._id, req.params.id, req.query), 'Customer bookings fetched successfully'));
