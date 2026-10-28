import * as S from './AgencyMessage.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';


export const conversations = asyncHandler(async (req, res) => sendSuccess(res, await S.listConversations(req.user._id)));
export const messages = asyncHandler(async (req, res) => sendSuccess(res, await S.getMessages(req.user._id, req.params.conversationId, req.query)));
export const send = asyncHandler(async (req, res) => sendSuccess(res, await S.sendMessage(req.user, req.body), 'Message sent', 201));
export const markRead = asyncHandler(async (req, res) => sendSuccess(res, await S.markConversationRead(req.user._id, req.params.conversationId), 'Marked as read'));
