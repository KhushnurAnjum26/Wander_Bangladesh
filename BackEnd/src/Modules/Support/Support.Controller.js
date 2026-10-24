import { sendResponse } from "../../Utils/ApiResponse.js";
import * as service from "./Support.Service.js";

export const create = async (req, res) => sendResponse(res, 201, await service.create(req.user._id, req.body), "Support request received");

