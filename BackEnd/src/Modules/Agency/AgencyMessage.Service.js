import { Conversation } from '../../Models/Conversation.js';
import Agency from '../../Models/Agency.js';
import User from '../../Models/User.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination from '../../Utils/Pagination.js';
import { assertValidId } from '../../Utils/ValidateId.js';
import { createNotification } from '../../Utils/Notify.js';

const MAX_TEXT = 1000;

// Uses the shared Conversation model: one thread per (traveller user, agency), messages are embedded.
//   conversation.user   = the traveller
//   conversation.agency = this agency's Agency document
//   message.sender      = 'partner' (the agency) or 'traveler'
const isIncoming = (message) => message.sender !== 'partner';

const getAgency = async (userId) => {
  const agency = await Agency.findOne({ user: userId }).select('_id companyName');
  if (!agency) throw new ApiError(404, 'Agency profile not found');
  return agency;
};

// A conversation that belongs to this agency, or 404 (so nobody can read other people's chats)
const getMyConversation = async (agency, id) => {
  assertValidId(id, 'conversation id');
  const conversation = await Conversation.findOne({ _id: id, agency: agency._id }).populate('user', 'name role');
  if (!conversation) throw new ApiError(404, 'Conversation not found');
  return conversation;
};

const unreadOf = (conversation) => conversation.messages.filter((m) => isIncoming(m) && !m.isRead).length;

// All chats of the agency, newest first, with the unread count of each
export const listConversations = async (userId) => {
  const agency = await getAgency(userId);
  const conversations = await Conversation.find({ agency: agency._id }).sort('-lastMessageAt').populate('user', 'name role');
  return conversations.map((c) => ({
    _id: c._id,
    with: c.user && { _id: c.user._id, name: c.user.name, role: c.user.role },
    lastMessage: (c.messages.at(-1)?.body ?? '').slice(0, 120),
    lastMessageAt: c.lastMessageAt,
    unreadCount: unreadOf(c),
  }));
};

// The latest messages of one chat, oldest first (?page=1&limit=30 - page 2 is older messages)
export const getMessages = async (userId, conversationId, query) => {
  const agency = await getAgency(userId);
  const conversation = await getMyConversation(agency, conversationId);
  const { page, limit, skip } = getPagination(query, 30, 100);
  const all = conversation.messages;
  const end = Math.max(all.length - skip, 0);
  const slice = all.slice(Math.max(end - limit, 0), end);
  const travellerId = conversation.user?._id;
  return {
    conversation: { _id: conversation._id, with: conversation.user && { _id: travellerId, name: conversation.user.name, role: conversation.user.role } },
    // sender is a user id, so the dashboard can tell "mine" from "theirs"
    items: slice.map((m) => ({ _id: m._id, sender: isIncoming(m) ? travellerId : userId, text: m.body, isRead: m.isRead, createdAt: m.createdAt })),
    total: all.length,
    page,
    limit,
  };
};

// body: { text, conversationId }  to reply in a chat
//    or { text, recipientId }     to start a chat (or continue the existing one with that traveller)
export const sendMessage = async (user, { conversationId, recipientId, text: rawText }) => {
  const text = String(rawText ?? '').trim();
  if (!text) throw new ApiError(400, 'Write a message first');
  if (text.length > MAX_TEXT) throw new ApiError(400, `Message can be at most ${MAX_TEXT} characters`);

  const agency = await getAgency(user._id);
  let conversation;
  let recipientUserId;
  if (conversationId) {
    conversation = await getMyConversation(agency, conversationId);
    recipientUserId = conversation.user._id;
  } else {
    assertValidId(recipientId, 'recipient id');
    if (user._id.equals(recipientId)) throw new ApiError(400, 'You cannot message yourself');
    const recipient = await User.findById(recipientId).select('name role isBlocked');
    if (!recipient) throw new ApiError(404, 'Recipient not found');
    if (recipient.isBlocked) throw new ApiError(403, 'This user cannot receive messages');
    if (recipient.role !== 'traveller') throw new ApiError(403, 'You can only message travellers');
    recipientUserId = recipient._id;
    // upsert: a traveller and an agency always share exactly one conversation
    conversation = await Conversation.findOneAndUpdate(
      { user: recipient._id, agency: agency._id },
      { $setOnInsert: { user: recipient._id, agency: agency._id, counterparty: agency.companyName, subject: `Message from ${agency.companyName}` } },
      { upsert: true, new: true },
    );
  }

  const updated = await Conversation.findOneAndUpdate(
    { _id: conversation._id },
    { $push: { messages: { sender: 'partner', body: text, isRead: true } }, $set: { lastMessageAt: new Date() } },
    { new: true },
  );
  const message = updated.messages.at(-1);

  createNotification(recipientUserId, { type: 'message', title: `New message from ${agency.companyName}`, message: text.slice(0, 80), link: '/messages' });
  return { _id: message._id, sender: user._id, text: message.body, isRead: message.isRead, createdAt: message.createdAt, conversation: conversation._id };
};

// Marks everything the traveller sent in this chat as read
export const markConversationRead = async (userId, conversationId) => {
  const agency = await getAgency(userId);
  const conversation = await getMyConversation(agency, conversationId);
  const updated = unreadOf(conversation);
  if (updated > 0) {
    await Conversation.updateOne(
      { _id: conversation._id },
      { $set: { 'messages.$[m].isRead': true } },
      { arrayFilters: [{ 'm.sender': { $ne: 'partner' }, 'm.isRead': false }] },
    );
  }
  return { updated };
};
