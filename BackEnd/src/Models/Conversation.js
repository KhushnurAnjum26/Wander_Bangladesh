import mongoose from "mongoose";

const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    sender: { type: String, enum: ["traveler", "partner", "support"], required: true },
    body: { type: String, required: true },
    isRead: { type: Boolean, default: false } // only meaningful for incoming messages
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Messages are embedded: a conversation is always read as a whole thread.
const conversationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    agency: { type: Schema.Types.ObjectId, ref: "Agency", default: null }, // set when the other side is an agency
    counterparty: { type: String, required: true },
    subject: { type: String, required: true },
    relatedRef: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now },
    messages: { type: [messageSchema], default: [] }
  },
  { timestamps: true }
);
conversationSchema.index({ user: 1, lastMessageAt: -1 });

export const Conversation = mongoose.models.Conversation || mongoose.model("Conversation", conversationSchema);
