import { SupportRequest } from "../../Models/SupportRequest.js";
import { Conversation } from "../../Models/Conversation.js";
import { SUPPORT_NAME } from "../../Utils/Helpers.js";

export async function create(userId, d) {
  const ticket = await SupportRequest.create({ ...d, user: userId });
  // Mirror it into the inbox so the traveller can follow up there.
  await Conversation.create({
    user: userId, counterparty: SUPPORT_NAME, subject: `Support: ${d.type}`, relatedRef: d.reference,
    messages: [{ sender: "traveler", body: d.description, isRead: true }]
  });
  return { ticketId: String(ticket._id), reference: `SR-${String(ticket._id).slice(-6).toUpperCase()}` };
}
