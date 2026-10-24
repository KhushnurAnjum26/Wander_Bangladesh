import { sendResponse } from "../../Utils/ApiResponse.js";
import * as service from "./Traveller.Service.js";

export const overview = async (req, res) => sendResponse(res, 200, await service.overview(req.user._id));
export const getPreferences = (req, res) => sendResponse(res, 200, service.getPreferences(req.user));
export const savePreferences = async (req, res) => sendResponse(res, 200, await service.savePreferences(req.user, req.body), "Preferences saved");
export const search = async (req, res) => sendResponse(res, 200, await service.search(req.user._id, req.query.q));
