import { Conversation } from "../../Models/Conversation.js";
import { Booking } from "../../Models/Booking.js";
import { ApiError } from "../../Utils/ApiError.js";
import { SUPPORT_NAME, assertObjectId } from "../../Utils/Helpers.js";

const serializeMsg = (m) => ({ id: String(m._id), sender: m.sender, body: m.body, createdAt: m.createdAt });
const unreadOf = (c) => c.messages.filter((m) => m.sender !== "traveler" && !m.isRead).length;

async function getConv(userId, id) {
  const c = await Conversation.findOne({ _id: assertObjectId(id, "Conversation not found."), user: userId });
  if (!c) throw new ApiError(404, "Conversation not found.");
  return c;
}

export async function listConversations(userId) {
  const convs = await Conversation.find({ user: userId }).sort({ lastMessageAt: -1, _id: -1 });
  const conversations = convs.map((c) => ({
    id: String(c._id),
    counterparty: c.counterparty,
    subject: c.subject,
    relatedRef: c.relatedRef,
    lastMessage: c.messages.at(-1)?.body ?? "",
    lastMessageAt: c.lastMessageAt,
    unread: unreadOf(c)
  }));
  return { conversations, unreadTotal: conversations.reduce((n, c) => n + c.unread, 0) };
}

export async function compose(userId, d) {
  const c = await Conversation.create({
    user: userId, counterparty: d.recipient, subject: d.subject, relatedRef: d.relatedRef,
    messages: [{ sender: "traveler", body: d.body, isRead: true }]
  });
  return { conversationId: String(c._id) };
}

export async function recipients(userId) {
  const partners = await Booking.distinct("partnerName", { traveller: userId, partnerName: { $ne: "" } });
  return { recipients: [SUPPORT_NAME, ...partners] };
}

/** Opening a conversation marks incoming messages as read. */
export async function open(userId, id) {
  const c = await getConv(userId, id);
  if (unreadOf(c) > 0) {
    await Conversation.updateOne(
      { _id: c._id },
      { $set: { "messages.$[m].isRead": true } },
      { arrayFilters: [{ "m.sender": { $ne: "traveler" } }] }
    );
  }
  return {
    conversation: { id: String(c._id), counterparty: c.counterparty, subject: c.subject, relatedRef: c.relatedRef },
    messages: c.messages.map(serializeMsg)
  };
}

export async function reply(userId, id, { body }) {
  const c = await getConv(userId, id);
  const updated = await Conversation.findOneAndUpdate(
    { _id: c._id },
    { $push: { messages: { sender: "traveler", body, isRead: true } }, $set: { lastMessageAt: new Date() } },
    { new: true }
  );
  return { message: serializeMsg(updated.messages.at(-1)) };
}

export async function remove(userId, id) {
  const c = await getConv(userId, id);
  await Conversation.deleteOne({ _id: c._id });
  return { deleted: true };
}
