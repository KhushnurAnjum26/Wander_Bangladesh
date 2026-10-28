import * as S from './AgencyNotification.Service.js';
import asyncHandler from '../../Utils/AsyncHandler.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';


export const list = asyncHandler(async (req, res) => sendSuccess(res, await S.listNotifications(req.user._id, req.query)));
export const unreadCount = asyncHandler(async (req, res) => sendSuccess(res, await S.getUnreadCount(req.user._id)));
export const readAll = asyncHandler(async (req, res) => sendSuccess(res, await S.markAllRead(req.user._id), 'All notifications marked as read'));
export const read = asyncHandler(async (req, res) => sendSuccess(res, await S.markRead(req.user._id, req.params.id), 'Marked as read'));
export const remove = asyncHandler(async (req, res) => { await S.removeNotification(req.user._id, req.params.id); sendSuccess(res, null, 'Deleted'); });
