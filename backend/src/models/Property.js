const mongoose = require('mongoose');
const { PROPERTY_TYPES, STATUSES, DIRECTIONS } = require('../utils/propertyConstants');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    name: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const historySchema = new mongoose.Schema(
  {
    from: { type: String, default: '' },
    to: { type: String, required: true },
    byName: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const lotSchema = new mongoose.Schema(
  {
    col: { type: Number, min: 0, max: 2 },
    row: { type: Number, min: 0, max: 2 },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 20 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: PROPERTY_TYPES, required: true },
    district: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 200 },
    area: { type: Number, required: true, min: 1 },
    bedrooms: { type: Number, default: 0, min: 0, max: 20 },
    direction: { type: String, enum: [...DIRECTIONS, ''], default: '' },
    price: { type: Number, required: true, min: 1 },
    legalNote: { type: String, trim: true, maxlength: 500, default: '' },
    description: { type: String, trim: true, maxlength: 3000, default: '' },
    status: { type: String, enum: STATUSES, default: 'available' },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    lot: { type: lotSchema, default: undefined },
    ridge: { type: String, enum: ['x', 'y'], default: 'x' },
    images: { type: [imageSchema], default: [] },
    statusHistory: { type: [historySchema], default: [] },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

propertySchema.index({ deleted: 1, status: 1 });
propertySchema.index({ agent: 1, deleted: 1 });

module.exports = mongoose.model('Property', propertySchema);