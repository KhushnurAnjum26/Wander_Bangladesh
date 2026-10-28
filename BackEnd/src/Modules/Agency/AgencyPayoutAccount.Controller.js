import * as S from './AgencyPayoutAccount.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.listMethods(req.user._id), 'Payout accounts fetched successfully'));

export const add = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.addMethod(req.user._id, req.body), 'Payout account added', 201));

export const makeDefault = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.makeDefault(req.user._id, req.params.id), 'Default payout account updated'));

export const remove = asyncHandler(async (req, res) => {
  await S.removeMethod(req.user._id, req.params.id);
  sendSuccess(res, null, 'Payout account removed');
});
