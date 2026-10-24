import mongoose from "mongoose";

const { Schema } = mongoose;

const paymentSchema = new Schema(
  {
    traveller: { type: Schema.Types.ObjectId, ref: "User", required: true },
    booking: { type: Schema.Types.ObjectId, ref: "Booking", default: null },
    reference: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    type: { type: String, enum: ["payment", "refund", "credit"], required: true },
    amount: { type: Number, required: true }, // signed whole BDT: payments negative
    status: { type: String, default: "Completed" },
    methodLabel: { type: String, default: "" }
  },
  { timestamps: true }
);
paymentSchema.index({ traveller: 1, createdAt: -1 });

export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
