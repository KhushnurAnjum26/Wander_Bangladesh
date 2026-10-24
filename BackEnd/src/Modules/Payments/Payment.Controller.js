import { sendResponse } from "../../Utils/ApiResponse.js";
import * as service from "./Payments.Service.js";

export const wallet = async (req, res) => sendResponse(res, 200, await service.wallet(req.user._id));
export const listTransactions = async (req, res) => sendResponse(res, 200, await service.listTransactions(req.user._id, req.query.limit));
export const getTransaction = async (req, res) => sendResponse(res, 200, await service.getTransaction(req.user._id, req.params.id));
export const listMethods = async (req, res) => sendResponse(res, 200, await service.listMethods(req.user._id));
export const addMethod = async (req, res) => sendResponse(res, 201, await service.addMethod(req.user._id, req.body), "Payment method added");
export const setDefaultMethod = async (req, res) => sendResponse(res, 200, await service.setDefaultMethod(req.user._id, req.params.id));
export const removeMethod = async (req, res) => sendResponse(res, 200, await service.removeMethod(req.user._id, req.params.id), "Payment method removed");

export const receipt = async (req, res) => {
  const { filename, text } = await service.receiptText(req.user, req.params.id);
  res.set({ "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` });
  res.send(text);
};
