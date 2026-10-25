import { sendResponse } from "../../Utils/ApiResponse.js";
import * as service from "./Messages.Service.js";

export const list = async (req, res) => sendResponse(res, 200, await service.listConversations(req.user._id));
export const compose = async (req, res) => sendResponse(res, 201, await service.compose(req.user._id, req.body), "Message sent");
export const recipients = async (req, res) => sendResponse(res, 200, await service.recipients(req.user._id));
export const open = async (req, res) => sendResponse(res, 200, await service.open(req.user._id, req.params.id));
export const reply = async (req, res) => sendResponse(res, 201, await service.reply(req.user._id, req.params.id, req.body), "Message sent");
export const remove = async (req, res) => sendResponse(res, 200, await service.remove(req.user._id, req.params.id), "Conversation deleted");
