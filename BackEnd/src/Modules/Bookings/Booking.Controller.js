import * as S from './Booking.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const create = wrap(async (req, res) => sendSuccess(res, await S.createBooking(req.body, req.user), 'Booked', 201));
export const mine = wrap(async (req, res) => sendSuccess(res, await S.getMyBookings(req.user._id)));
export const agency = wrap(async (req, res) => sendSuccess(res, await S.getAgencyBookings(req.user._id)));
export const status = wrap(async (req, res) => sendSuccess(res, await S.updateStatus(req.params.id, req.body.status, req.user), 'Updated'));
export const cancel = wrap(async (req, res) => sendSuccess(res, await S.cancelMine(req.params.id, req.user), 'Cancelled'));