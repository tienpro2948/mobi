const { Schema, model } = require('mongoose');
const { STAGES, LOST_REASONS } = require('../utils/crmConstants');

const stageLogSchema = new Schema(
  {
    from: { type: String, default: '' },
    to: { type: String, required: true },
    byName: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const opportunitySchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    stage: { type: String, enum: STAGES, default: 'received' },
    expectedPrice: { type: Number, default: 0, min: 0 },
    lostReason: { type: String, enum: [...LOST_REASONS, ''], default: '' },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    stageHistory: { type: [stageLogSchema], default: [] },
    closedAt: { type: Date, default: null },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

opportunitySchema.index({ agent: 1, stage: 1 });
opportunitySchema.index({ property: 1, stage: 1 });
opportunitySchema.index({ customer: 1, property: 1 });

module.exports = model('Opportunity', opportunitySchema);