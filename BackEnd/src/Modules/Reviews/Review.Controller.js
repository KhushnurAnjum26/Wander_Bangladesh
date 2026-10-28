import * as S from './Review.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const forPackage = wrap(async (req, res) => sendSuccess(res, await S.listForPackage(req.params.packageId)));
export const mine = wrap(async (req, res) => sendSuccess(res, await S.listMine(req.user._id)));
export const create = wrap(async (req, res) => sendSuccess(res, await S.create(req.user, req.body), 'Review added', 201));
export const update = wrap(async (req, res) => sendSuccess(res, await S.update(req.user, req.params.id, req.body), 'Review updated'));
export const remove = wrap(async (req, res) => { await S.remove(req.user, req.params.id); sendSuccess(res, null, 'Review deleted'); });
