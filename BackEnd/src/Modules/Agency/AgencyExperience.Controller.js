import * as S from './AgencyExperience.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.listExperiences(req.user._id, req.query), 'Experiences fetched successfully'));

export const getOne = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.getExperience(req.user._id, req.params.id), 'Experience fetched successfully'));

export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.createExperience(req.user, req.body), 'Experience created', 201));

export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.updateExperience(req.user._id, req.params.id, req.body), 'Experience updated'));

export const setStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, await S.setExperienceStatus(req.user._id, req.params.id, req.body?.status), 'Experience status updated'));

export const remove = asyncHandler(async (req, res) => {
  await S.deleteExperience(req.user._id, req.params.id);
  sendSuccess(res, null, 'Experience deleted');
});
