import * as S from './Package.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const getAll = wrap(async (req, res) => sendSuccess(res, await S.getPackages(req.query)));
export const getOne = wrap(async (req, res) => sendSuccess(res, await S.getPackageById(req.params.id)));
export const getMine = wrap(async (req, res) => sendSuccess(res, await S.getMyPackages(req.user._id)));
export const create = wrap(async (req, res) => sendSuccess(res, await S.createPackage(req.body, req.user), 'Created', 201));
export const update = wrap(async (req, res) => sendSuccess(res, await S.updatePackage(req.params.id, req.body, req.user), 'Updated'));
export const remove = wrap(async (req, res) => { await S.deletePackage(req.params.id, req.user); sendSuccess(res, null, 'Deleted'); });