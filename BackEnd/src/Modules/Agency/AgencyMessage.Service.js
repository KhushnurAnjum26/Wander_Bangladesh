import Conversation from '../../Models/Conversation.js';
import Message from '../../Models/Message.js';
import User from '../../Models/User.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination from '../../Utils/Pagination.js';
import { assertValidId } from '../../Utils/ValidateId.js';
import { createNotification } from '../../Utils/Notify.js';

const MAX_TEXT = 1000;

// A conversation the user is part of, or 404 (so nobody can read other people's chats)
const getMyConversation = async (userId, id) => {
  assertValidId(id, 'conversation id');
  const conversation = await Conversation.findOne({ _id: id, participants: userId }).populate('participants', 'name role');
  if (!conversation) throw new ApiError(404, 'Conversation not found');
  return conversation;
};

const otherPerson = (conversation, userId) => conversation.participants.find((p) => !p._id.equals(userId));

// All chats of the agency, newest first, with the unread count of each
export const listConversations = async (userId) => {
  const conversations = await Conversation.find({ participants: userId }).sort('-lastMessageAt').populate('participants', 'name role');
  const unread = await Message.aggregate([
    { $match: { conversation: { $in: conversations.map((c) => c._id) }, sender: { $ne: userId }, isRead: false } },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);
  return conversations.map((c) => ({
    _id: c._id,
    with: otherPerson(c, userId),
    lastMessage: c.lastMessage,
    lastMessageAt: c.lastMessageAt,
    unreadCount: unread.find((u) => u._id.equals(c._id))?.count ?? 0,
  }));
};

// The latest messages of one chat, oldest first (?page=1&limit=30 - page 2 is older messages)
export const getMessages = async (userId, conversationId, query) => {
  const conversation = await getMyConversation(userId, conversationId);
  const { page, limit, skip } = getPagination(query, 30, 100);
  const [latest, total] = await Promise.all([
    Message.find({ conversation: conversation._id }).sort('-createdAt').skip(skip).limit(limit),
    Message.countDocuments({ conversation: conversation._id }),
  ]);
  return { conversation: { _id: conversation._id, with: otherPerson(conversation, userId) }, items: latest.reverse(), total, page, limit };
};

// body: { text, conversationId }  to reply in a chat
//    or { text, recipientId }     to start a chat (or continue the existing one with that person)
export const sendMessage = async (user, { conversationId, recipientId, text: rawText }) => {
  const text = String(rawText ?? '').trim();
  if (!text) throw new ApiError(400, 'Write a message first');
  if (text.length > MAX_TEXT) throw new ApiError(400, `Message can be at most ${MAX_TEXT} characters`);

  let conversation;
  let recipient;
  if (conversationId) {
    conversation = await getMyConversation(user._id, conversationId);
    recipient = otherPerson(conversation, user._id);
  } else {
    assertValidId(recipientId, 'recipient id');
    if (user._id.equals(recipientId)) throw new ApiError(400, 'You cannot message yourself');
    recipient = await User.findById(recipientId).select('name role isBlocked');
    if (!recipient) throw new ApiError(404, 'Recipient not found');
    if (recipient.isBlocked) throw new ApiError(403, 'This user cannot receive messages');

    const participants = [user._id, recipient._id].sort((a, b) => String(a).localeCompare(String(b)));
    // upsert: two people always share exactly one conversation, even if both write at the same time
    conversation = await Conversation.findOneAndUpdate(
      { key: participants.join('_') },
      { $setOnInsert: { participants } },
      { upsert: true, new: true },
    );
  }

  const message = await Message.create({ conversation: conversation._id, sender: user._id, text });
  conversation.lastMessage = text.slice(0, 120);
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  createNotification(recipient._id, { type: 'message', title: `New message from ${user.name}`, message: text.slice(0, 80), link: '/messages' });
  return message;
};

// Marks everything the other person sent in this chat as read
export const markConversationRead = async (userId, conversationId) => {
  const conversation = await getMyConversation(userId, conversationId);
  const result = await Message.updateMany(
    { conversation: conversation._id, sender: { $ne: userId }, isRead: false },
    { isRead: true, readAt: new Date() },
  );
  return { updated: result.modifiedCount };
};
