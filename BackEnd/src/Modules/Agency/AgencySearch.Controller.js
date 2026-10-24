import * as S from './AgencySearch.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const search = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.search(req.user._id, req.query), 'Search results fetched'));
