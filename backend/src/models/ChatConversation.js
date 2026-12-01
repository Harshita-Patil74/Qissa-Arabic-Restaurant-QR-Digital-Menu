import mongoose from 'mongoose';

const ChatConversationSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    tableCode: {
      type: String,
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    language: {
      type: String,
      enum: ['en', 'ar'],
      default: 'en',
    },
    channel: {
      type: String,
      enum: ['text', 'voice', 'swipe'],
      default: 'text',
    },
  },
  { timestamps: true }
);

// TTL index: auto-delete conversations after 180 days
ChatConversationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });
ChatConversationSchema.index({ sessionId: 1, lastMessageAt: -1 });

export const ChatConversation = mongoose.model('ChatConversation', ChatConversationSchema);
