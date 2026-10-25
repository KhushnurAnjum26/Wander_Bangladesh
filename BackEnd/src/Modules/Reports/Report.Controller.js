import * as S from './Report.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const create = wrap(async (req, res) => sendSuccess(res, await S.createReport(req.body, req.user), 'Report submitted', 201));
export const mine = wrap(async (req, res) => sendSuccess(res, await S.getMyReports(req.user._id)));
