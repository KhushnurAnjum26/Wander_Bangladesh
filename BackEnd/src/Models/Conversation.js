import mongoose from 'mongoose';

// One conversation between two users (for example an agency and a traveller).
const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  key: { type: String, required: true, unique: true }, // sorted ids joined, so a pair has only one conversation
  lastMessage: String,
  lastMessageAt: { type: Date, default: Date.now },
}, { timestamps: true });

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

export default mongoose.model('Conversation', conversationSchema);
