import * as DivisionService from './Division.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const getAll = wrap(async (req, res) => sendSuccess(res, await DivisionService.getAllDivisions(req.query)));
export const getOne = wrap(async (req, res) => sendSuccess(res, await DivisionService.getDivisionById(req.params.id)));
export const getOneAdmin = wrap(async (req, res) => sendSuccess(res, await DivisionService.getDivisionForAdmin(req.params.id)));
export const create = wrap(async (req, res) => sendSuccess(res, await DivisionService.createDivision(req.body), 'Created', 201));
export const update = wrap(async (req, res) => sendSuccess(res, await DivisionService.updateDivision(req.params.id, req.body), 'Updated'));
export const remove = wrap(async (req, res) => sendSuccess(res, await DivisionService.deleteDivision(req.params.id), 'Deleted'));

export const addItem = wrap(async (req, res) =>
  sendSuccess(res, await DivisionService.addItem(req.params.id, req.params.section, req.body), 'Added', 201));
export const updateItem = wrap(async (req, res) =>
  sendSuccess(res, await DivisionService.updateItem(req.params.id, req.params.section, req.params.itemId, req.body), 'Updated'));
export const removeItem = wrap(async (req, res) =>
  sendSuccess(res, await DivisionService.removeItem(req.params.id, req.params.section, req.params.itemId), 'Deleted'));