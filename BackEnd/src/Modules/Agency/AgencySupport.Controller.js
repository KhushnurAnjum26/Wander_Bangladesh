import * as S from './AgencySupport.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.listRequests(req.user._id, req.query), 'Support requests fetched successfully'));

export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.createRequest(req.user, req.body), 'Support request received', 201));
