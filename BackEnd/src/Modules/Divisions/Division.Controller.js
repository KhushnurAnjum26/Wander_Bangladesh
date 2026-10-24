import * as DivisionService from './Division.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const getAll  = wrap(async (req, res) => sendSuccess(res, await DivisionService.getAllDivisions(req.query)));
export const getOne  = wrap(async (req, res) => sendSuccess(res, await DivisionService.getDivisionById(req.params.id)));
export const create  = wrap(async (req, res) => sendSuccess(res, await DivisionService.createDivision(req.body), 'Created', 201));
export const update  = wrap(async (req, res) => sendSuccess(res, await DivisionService.updateDivision(req.params.id, req.body), 'Updated'));