import * as S from './Contact.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const info = wrap(async (req, res) => sendSuccess(res, await S.getContactInfo()));
export const saveInfo = wrap(async (req, res) => sendSuccess(res, await S.saveContactInfo(req.body), 'Contact details saved'));
export const create = wrap(async (req, res) =>
  sendSuccess(res, await S.createMessage(req.body, req.headers.authorization, req.ip), 'Message sent. We will get back to you soon.', 201));
export const list = wrap(async (req, res) => sendSuccess(res, await S.listMessages(req.query)));
export const update = wrap(async (req, res) => sendSuccess(res, await S.updateMessage(req.params.id, req.body), 'Message updated'));
export const remove = wrap(async (req, res) => { await S.deleteMessage(req.params.id); sendSuccess(res, null, 'Message deleted'); });
