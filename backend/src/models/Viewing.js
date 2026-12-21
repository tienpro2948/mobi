const { Schema, model } = require('mongoose');
const { VIEWING_STATUS } = require('../utils/crmConstants');

const viewingSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    scheduledAt: { type: Date, required: true },
    durationMin: { type: Number, default: 60, min: 15, max: 240 },
    endAt: { type: Date, required: true },
    meetingPoint: { type: String, trim: true, maxlength: 200, default: '' },
    status: { type: String, enum: VIEWING_STATUS, default: 'pending' },
    cancelReason: { type: String, trim: true, maxlength: 300, default: '' },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Giờ kết thúc tính từ giờ bắt đầu và thời lượng, dùng để kiểm tra trùng giờ
viewingSchema.pre('validate', function setEndAt() {
  if (this.scheduledAt) {
    this.endAt = new Date(this.scheduledAt.getTime() + (this.durationMin || 60) * 60000);
  }
});

viewingSchema.index({ agent: 1, scheduledAt: 1 });
viewingSchema.index({ property: 1, scheduledAt: 1 });
viewingSchema.index({ customer: 1 });

module.exports = model('Viewing', viewingSchema);