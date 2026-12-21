const Opportunity = require('../models/Opportunity');
const Customer = require('../models/Customer');
const Property = require('../models/Property');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination } = require('../utils/pagination');
const { brief, isObjectId } = require('../utils/refs');
const { STAGES, OPEN_STAGES } = require('../utils/crmConstants');
const { scopeFor, loadForUser, resolveActiveAgent } = require('../services/access.service');
const pipeline = require('../services/pipeline.service');
const { validateOpportunityCreate, validateStage } = require('../validators/crm.validator');

const POPULATE = [
  { path: 'customer', select: 'name phone' },
  { path: 'property', select: 'code title price status' },
  { path: 'agent', select: 'name' },
];

function present(o) {
  return {
    id: String(o._id),
    stage: o.stage,
    lostReason: o.lostReason || '',
    expectedPrice: o.expectedPrice || 0,
    note: o.note || '',
    customer: brief(o.customer, ['name', 'phone']),
    property: brief(o.property, ['code', 'title', 'price', 'status']),
    agent: brief(o.agent, ['name']),
    stageHistory: (o.stageHistory || []).map((h) => ({ from: h.from, to: h.to, byName: h.byName, at: h.at })),
    closedAt: o.closedAt,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

function buildFilter(query, user) {
  const filter = { deleted: false, ...scopeFor(user) };
  if (STAGES.includes(query.stage)) filter.stage = query.stage;
  else if (query.open === 'true') filter.stage = { $in: OPEN_STAGES };
  if (isObjectId(query.customerId)) filter.customer = query.customerId;
  if (isObjectId(query.propertyId)) filter.property = query.propertyId;
  if (user.role === 'manager' && isObjectId(query.agent)) filter.agent = query.agent;
  return filter;
}

const listOpportunities = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query, req.user);
  const { page, limit, skip } = parsePagination(req.query);

  const [docs, total] = await Promise.all([
    Opportunity.find(filter).populate(POPULATE).sort({ updatedAt: -1 }).skip(skip).limit(limit),
    Opportunity.countDocuments(filter),
  ]);

  res.json({ success: true, data: { items: docs.map(present), total, page, limit } });
});

const createOpportunity = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const data = validateOpportunityCreate(body);
  const customer = await loadForUser(Customer, data.customerId, req.user);
  const property = await loadForUser(Property, data.propertyId, req.user);

  if (property.status === 'sold') throw new ApiError(409, 'Căn này đã bán');

  const duplicate = await Opportunity.exists({
    customer: customer._id,
    property: property._id,
    deleted: false,
    stage: { $in: OPEN_STAGES },
  });
  if (duplicate) throw new ApiError(409, 'Khách này đang có cơ hội mở với căn này');

  let agentId = customer.agent;
  if (req.user.role === 'agent') {
    agentId = req.user._id;
  } else if (body.agent) {
    agentId = (await resolveActiveAgent(body.agent))._id;
  }

  const doc = await Opportunity.create({
    customer: customer._id,
    property: property._id,
    agent: agentId,
    stage: 'received',
    expectedPrice: data.expectedPrice,
    note: data.note,
    stageHistory: [{ from: '', to: 'received', byName: req.user.name }],
  });

  await doc.populate(POPULATE);
  res.status(201).json({ success: true, data: { opportunity: present(doc) } });
});

const getOpportunity = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Opportunity, req.params.id, req.user);
  await doc.populate(POPULATE);
  res.json({ success: true, data: { opportunity: present(doc) } });
});

const updateStage = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Opportunity, req.params.id, req.user);
  const { stage, lostReason } = validateStage(req.body || {});

  await pipeline.changeStage(doc, { stage, lostReason }, req.user);
  await doc.populate(POPULATE);
  res.json({ success: true, data: { opportunity: present(doc) } });
});

const deleteOpportunity = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Opportunity, req.params.id, req.user);
  if (doc.stage !== 'received') {
    throw new ApiError(409, 'Chỉ xóa được cơ hội ở giai đoạn tiếp nhận');
  }
  doc.deleted = true;
  await doc.save();
  res.json({ success: true, message: 'Đã xóa cơ hội' });
});

module.exports = {
  listOpportunities,
  createOpportunity,
  getOpportunity,
  updateStage,
  deleteOpportunity,
};