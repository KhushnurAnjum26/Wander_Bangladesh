import { sendResponse } from "../../Utils/ApiResponse.js";
import * as service from "./SavedPlaces.Service.js";

export const list = async (req, res) => sendResponse(res, 200, await service.list(req.user._id));
export const available = async (req, res) => sendResponse(res, 200, await service.available(req.user._id));
export const save = async (req, res) => sendResponse(res, 201, await service.save(req.user._id, req.body), "Place saved");
export const remove = async (req, res) => sendResponse(res, 200, await service.remove(req.user._id, req.params.id), "Place removed");
