const { Schema, model } = require('mongoose');
const { INTERESTS } = require('../utils/crmConstants');

// Mỗi buổi xem chỉ có tối đa một phản hồi
const feedbackSchema = new Schema(
  {
    viewing: { type: Schema.Types.ObjectId, ref: 'Viewing', required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    interest: { type: String, enum: INTERESTS, required: true },
    offerPrice: { type: Number, default: 0, min: 0 },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
    nextStep: { type: String, trim: true, maxlength: 300, default: '' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

feedbackSchema.index({ agent: 1, createdAt: -1 });
feedbackSchema.index({ isRead: 1 });

module.exports = model('Feedback', feedbackSchema);