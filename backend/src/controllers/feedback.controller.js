const Feedback = require('../models/Feedback');
const Viewing = require('../models/Viewing');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination } = require('../utils/pagination');
const { brief, idOf, isObjectId } = require('../utils/refs');
const { INTERESTS } = require('../utils/crmConstants');
const { scopeFor, loadForUser } = require('../services/access.service');
const { validateFeedback } = require('../validators/crm.validator');

const POPULATE = [
  { path: 'customer', select: 'name phone' },
  { path: 'property', select: 'code title' },
  { path: 'agent', select: 'name' },
];

function present(f) {
  return {
    id: String(f._id),
    viewingId: idOf(f.viewing),
    interest: f.interest,
    offerPrice: f.offerPrice || 0,
    comment: f.comment || '',
    nextStep: f.nextStep || '',
    isRead: Boolean(f.isRead),
    customer: brief(f.customer, ['name', 'phone']),
    property: brief(f.property, ['code', 'title']),
    agent: brief(f.agent, ['name']),
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
  };
}

function buildFilter(query, user) {
  const filter = { ...scopeFor(user) };
  if (INTERESTS.includes(query.interest)) filter.interest = query.interest;
  if (query.read === 'false') filter.isRead = false;
  if (query.read === 'true') filter.isRead = true;
  if (isObjectId(query.propertyId)) filter.property = query.propertyId;
  if (isObjectId(query.customerId)) filter.customer = query.customerId;
  return filter;
}

const listFeedback = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query, req.user);
  const { page, limit, skip } = parsePagination(req.query);

  const [docs, total] = await Promise.all([
    Feedback.find(filter).populate(POPULATE).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Feedback.countDocuments(filter),
  ]);

  res.json({ success: true, data: { items: docs.map(present), total, page, limit } });
});

// Chỉ ghi phản hồi cho buổi xem đã hoàn thành. Khách, căn và môi giới lấy từ buổi xem, không lấy từ client.
const createFeedback = asyncHandler(async (req, res) => {
  const data = validateFeedback(req.body || {});
  const viewing = await loadForUser(Viewing, data.viewingId, req.user);

  if (viewing.status !== 'done') {
    throw new ApiError(409, 'Chỉ ghi phản hồi sau khi buổi xem đã hoàn thành');
  }
  const exists = await Feedback.exists({ viewing: viewing._id });
  if (exists) throw new ApiError(409, 'Buổi xem này đã có phản hồi');

  const doc = await Feedback.create({
    viewing: viewing._id,
    customer: viewing.customer,
    property: viewing.property,
    agent: viewing.agent,
    interest: data.interest,
    offerPrice: data.offerPrice,
    comment: data.comment,
    nextStep: data.nextStep,
  });

  await doc.populate(POPULATE);
  res.status(201).json({ success: true, data: { feedback: present(doc) } });
});

const getFeedback = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Feedback, req.params.id, req.user);
  await doc.populate(POPULATE);
  res.json({ success: true, data: { feedback: present(doc) } });
});

const markRead = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Feedback, req.params.id, req.user);
  doc.isRead = true;
  await doc.save();
  await doc.populate(POPULATE);
  res.json({ success: true, data: { feedback: present(doc) } });
});

module.exports = { listFeedback, createFeedback, getFeedback, markRead };