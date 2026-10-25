import { sendResponse } from "../../Utils/ApiResponse.js";
import * as service from "./Bookings.Service.js";

export const list = async (req, res) => sendResponse(res, 200, await service.list(req.user._id, req.query.status));
export const create = async (req, res) => sendResponse(res, 201, await service.create(req.user, req.body), "Journey created");
export const get = async (req, res) => sendResponse(res, 200, await service.get(req.user._id, req.params.id));
export const update = async (req, res) => sendResponse(res, 200, await service.update(req.user._id, req.params.id, req.body), "Journey updated");
export const confirm = async (req, res) => sendResponse(res, 200, await service.confirm(req.user._id, req.params.id, req.body), "Booking confirmed");
export const cancel = async (req, res) => sendResponse(res, 200, await service.cancel(req.user._id, req.params.id), "Journey cancelled");
export const remove = async (req, res) => sendResponse(res, 200, await service.remove(req.user._id, req.params.id), "Journey deleted");

export const itinerary = async (req, res) => {
  const { filename, text } = await service.itineraryText(req.user._id, req.params.id);
  res.set({ "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` });
  res.send(text);
};
