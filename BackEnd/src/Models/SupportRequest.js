import mongoose from "mongoose";

const { Schema } = mongoose;

const supportRequestSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    reference: { type: String, default: "" },
    priority: { type: String, enum: ["Standard", "Urgent"], default: "Standard" },
    description: { type: String, required: true },
    status: { type: String, default: "Open" }, // Open | In progress | Resolved | Closed
    // Admin reply (added for the admin support inbox)
    reply: { type: String, default: "" },
    repliedAt: { type: Date },
    repliedBy: { type: Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

export const SupportRequest = mongoose.models.SupportRequest || mongoose.model("SupportRequest", supportRequestSchema);
