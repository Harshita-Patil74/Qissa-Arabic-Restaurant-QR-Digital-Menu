import mongoose from 'mongoose';

const ActivityLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    module: {
      type: String,
      required: true,
      enum: [
        'menu',
        'category',
        'table',
        'special',
        'settings',
        'ai_assistant',
        'ratings',
        'feedback',
        'activity',
      ],
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    performedByName: {
      type: String,
      required: true,
      trim: true,
    },
    performedByEmail: {
      type: String,
      required: true,
      trim: true,
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    updatedValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    relatedRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    relatedRecordModel: {
      type: String,
      enum: ['MenuItem', 'Category', 'Table', 'Special', 'Restaurant'],
      default: null,
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'warning'],
      default: 'success',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

// Indexes for efficient queries
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ module: 1, createdAt: -1 });
ActivityLogSchema.index({ action: 1, createdAt: -1 });
ActivityLogSchema.index({ performedBy: 1, createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', ActivityLogSchema);
