import { sendResponse } from "../../Utils/ApiResponse.js";
import * as service from "./Notifications.Service.js";

export const list = async (req, res) => sendResponse(res, 200, await service.list(req.user._id));

export const markAllRead = async (req, res) => {
  await service.markAllRead(req.user._id);
  sendResponse(res, 200, { ok: true }, "All notifications marked as read");
};

export const markRead = async (req, res) => {
  await service.markRead(req.user._id, req.params.id);
  sendResponse(res, 200, { ok: true });
};
