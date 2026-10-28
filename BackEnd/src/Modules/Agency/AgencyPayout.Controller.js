import * as S from './AgencyPayout.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const summary = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getPayoutSummary(req.user._id), 'Cash-out summary fetched successfully'));

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.listPayouts(req.user._id, req.query), 'Cash-outs fetched successfully'));

export const request = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.requestPayout(req.user, req.body), 'Cash-out requested', 201));
