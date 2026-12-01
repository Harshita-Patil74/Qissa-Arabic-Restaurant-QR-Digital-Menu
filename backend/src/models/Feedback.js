import mongoose from 'mongoose';

const FeedbackSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      enum: [
        'general',
        'food_quality',
        'menu_information',
        'incorrect_price',
        'missing_dish_information',
        'website_experience',
        'ai_assistant',
        'suggestions',
        'other',
      ],
      default: 'general',
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    relatedDishId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      default: null,
    },
    relatedDishName: {
      type: String,
      default: null,
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      default: null,
    },
    tableNumber: {
      type: String,
      default: null,
    },
    customerName: {
      type: String,
      default: null,
      trim: true,
    },
    status: {
      type: String,
      enum: ['new', 'under_review', 'resolved', 'rejected'],
      default: 'new',
    },
    adminNotes: [
      {
        note: { type: String, required: true, trim: true },
        addedBy: { type: String, default: 'Admin' },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: String, default: 'Admin' },
        changedAt: { type: Date, default: Date.now },
        note: { type: String, default: '' },
      },
    ],
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: String, default: null },
  },
  { timestamps: true }
);

// Index for efficient admin queries
FeedbackSchema.index({ status: 1, createdAt: -1 });
FeedbackSchema.index({ category: 1, createdAt: -1 });
FeedbackSchema.index({ tableId: 1 });

export const Feedback = mongoose.model('Feedback', FeedbackSchema);
