import * as S from './Payment.Service.js';
import { sendSuccess, sendResponse } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const client = () => process.env.CLIENT_URL || 'http://localhost:5173';

export const init = wrap(async (req, res) => sendSuccess(res, await S.initPayment(req.params.bookingId, req.user)));

// SSLCommerz POSTs form data to these, then we redirect the browser to the frontend
export const success = async (req, res) => {
  try {
    const payment = await S.confirmPayment(req.body);
    const status = payment.status === 'success' ? 'success' : 'failed';
    res.redirect(`${client()}/?payment=${status}&tran=${req.body.tran_id}`);
  } catch {
    res.redirect(`${client()}/?payment=failed`);
  }
};

export const fail = async (req, res) => {
  await S.markFailed(req.body.tran_id);
  res.redirect(`${client()}/?payment=failed&tran=${req.body.tran_id}`);
};

export const cancel = async (req, res) => {
  await S.markFailed(req.body.tran_id);
  res.redirect(`${client()}/?payment=cancelled&tran=${req.body.tran_id}`);
};

// Server-to-server notification (only reaches you once deployed online)
export const ipn = async (req, res) => {
  try { await S.confirmPayment(req.body); } catch { /* ignore */ }
  res.json({ received: true });
};

export const mine = wrap(async (req, res) => sendSuccess(res, await S.getMyPayments(req.user._id)));

// Traveller wallet / transactions / saved methods
export const wallet = wrap(async (req, res) => sendResponse(res, 200, await S.wallet(req.user._id)));
export const listTransactions = wrap(async (req, res) => sendResponse(res, 200, await S.listTransactions(req.user._id, req.query.limit)));
export const getTransaction = wrap(async (req, res) => sendResponse(res, 200, await S.getTransaction(req.user._id, req.params.id)));
export const listMethods = wrap(async (req, res) => sendResponse(res, 200, await S.listMethods(req.user._id)));
export const addMethod = wrap(async (req, res) => sendResponse(res, 201, await S.addMethod(req.user._id, req.body), 'Payment method added'));
export const setDefaultMethod = wrap(async (req, res) => sendResponse(res, 200, await S.setDefaultMethod(req.user._id, req.params.id)));
export const removeMethod = wrap(async (req, res) => sendResponse(res, 200, await S.removeMethod(req.user._id, req.params.id), 'Payment method removed'));
export const receipt = wrap(async (req, res) => {
  const { filename, text } = await S.receiptText(req.user, req.params.id);
  res.set({ 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': `attachment; filename="${filename}"` });
  res.send(text);
});
