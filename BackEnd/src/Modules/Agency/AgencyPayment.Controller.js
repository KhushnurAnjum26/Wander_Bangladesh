import * as S from './AgencyPayment.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.listPayments(req.user._id, req.query), 'Payments fetched successfully'));

export const summary = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getPaymentSummary(req.user._id), 'Payment summary fetched successfully'));

export const getOne = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getPayment(req.user._id, req.params.id), 'Payment details fetched'));

export const status = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getPaymentStatus(req.user._id, req.params.id), 'Payment status fetched'));
