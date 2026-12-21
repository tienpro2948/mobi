const { Schema, model } = require('mongoose');
const { INTERACTION_TYPES } = require('../utils/crmConstants');
const { PROPERTY_TYPES } = require('../utils/propertyConstants');

const interactionSchema = new Schema(
  {
    type: { type: String, enum: INTERACTION_TYPES, required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    byName: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: true }
);

const customerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    phone: { type: String, required: true, trim: true, index: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    budgetMin: { type: Number, default: 0, min: 0 },
    budgetMax: { type: Number, default: 0, min: 0 },
    districts: { type: [String], default: [] },
    types: { type: [{ type: String, enum: PROPERTY_TYPES }], default: [] },
    bedrooms: { type: Number, default: 0, min: 0, max: 20 },
    note: { type: String, trim: true, maxlength: 1000, default: '' },
    agent: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    interactions: { type: [interactionSchema], default: [] },
    lastContactAt: { type: Date, default: null },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

customerSchema.index({ agent: 1, deleted: 1 });

module.exports = model('Customer', customerSchema);