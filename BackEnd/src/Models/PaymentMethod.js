import mongoose from "mongoose";

const { Schema } = mongoose;

// Never store full card numbers or CVC - only brand + last 4 + expiry (or a gateway token later).
const paymentMethodSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["card", "bank"], required: true },
    label: { type: String, required: true }, // "Visa", "Bank of Dhaka"
    last4: { type: String, required: true },
    holder: { type: String, default: "" },
    expMonth: Number,
    expYear: Number,
    isDefault: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const PaymentMethod = mongoose.models.PaymentMethod || mongoose.model("PaymentMethod", paymentMethodSchema);
