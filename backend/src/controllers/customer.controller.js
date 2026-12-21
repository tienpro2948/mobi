const Customer = require('../models/Customer');
const Opportunity = require('../models/Opportunity');
const Viewing = require('../models/Viewing');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination } = require('../utils/pagination');
const { brief, isObjectId } = require('../utils/refs');
const { PROPERTY_TYPES } = require('../utils/propertyConstants');
const { ACTIVE_VIEWING, OPEN_STAGES } = require('../utils/crmConstants');
const { scopeFor, loadForUser, ownerFor, resolveActiveAgent } = require('../services/access.service');
const { matchProperties } = require('../services/matching.service');
const { validateCustomer, validateInteraction } = require('../validators/crm.validator');

const SORTS = {
  newest: { updatedAt: -1 },
  name: { name: 1 },
  budget_desc: { budgetMax: -1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function present(c) {
  return {
    id: String(c._id),
    name: c.name,
    phone: c.phone,
    email: c.email || '',
    budgetMin: c.budgetMin || 0,
    budgetMax: c.budgetMax || 0,
    districts: c.districts || [],
    types: c.types || [],
    bedrooms: c.bedrooms || 0,
    note: c.note || '',
    agent: brief(c.agent, ['name']),
    lastContactAt: c.lastContactAt,
    interactions: (c.interactions || [])
      .map((i) => ({ id: String(i._id), type: i.type, note: i.note, byName: i.byName, at: i.at }))
      .sort((a, b) => new Date(b.at) - new Date(a.at)),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

function summaryOf(p) {
  return {
    id: String(p._id),
    code: p.code,
    title: p.title,
    type: p.type,
    district: p.district,
    price: p.price,
    bedrooms: p.bedrooms,
    status: p.status,
  };
}

function buildFilter(query, user) {
  const filter = { deleted: false, ...scopeFor(user) };

  const keyword = String(query.q || '').trim();
  if (keyword) {
    const re = new RegExp(escapeRegex(keyword), 'i');
    filter.$or = [{ name: re }, { phone: re }];
  }
  if (query.district) {
    filter.districts = new RegExp(`^${escapeRegex(String(query.district).trim())}$`, 'i');
  }
  if (PROPERTY_TYPES.includes(query.type)) filter.types = query.type;

  const minBudget = Number(query.minBudget);
  const maxBudget = Number(query.maxBudget);
  if (minBudget > 0) filter.budgetMax = { $gte: minBudget };
  if (maxBudget > 0) filter.budgetMin = { $lte: maxBudget };

  if (user.role === 'manager' && isObjectId(query.agent)) filter.agent = query.agent;
  return filter;
}

async function ensurePhoneFree(phone, exceptId) {
  const filter = { phone, deleted: false };
  if (exceptId) filter._id = { $ne: exceptId };
  if (await Customer.exists(filter)) {
    throw new ApiError(409, 'Số điện thoại này đã có hồ sơ khách', {
      phone: 'Số này đã có trong hệ thống',
    });
  }
}

const listCustomers = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query, req.user);
  const { page, limit, skip } = parsePagination(req.query);
  const sort = SORTS[req.query.sort] ? req.query.sort : 'newest';

  const [docs, total] = await Promise.all([
    Customer.find(filter)
      .select('-interactions')
      .populate('agent', 'name')
      .sort(SORTS[sort])
      .skip(skip)
      .limit(limit),
    Customer.countDocuments(filter),
  ]);

  res.json({ success: true, data: { items: docs.map(present), total, page, limit } });
});

const createCustomer = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const data = validateCustomer(body);
  await ensurePhoneFree(data.phone);
  data.agent = await ownerFor(req.user, body.agent);

  const doc = await Customer.create(data);
  await doc.populate('agent', 'name');
  res.status(201).json({ success: true, data: { customer: present(doc) } });
});

const getCustomer = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Customer, req.params.id, req.user);
  await doc.populate('agent', 'name');
  res.json({ success: true, data: { customer: present(doc) } });
});

const updateCustomer = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Customer, req.params.id, req.user);
  const body = req.body || {};
  const data = validateCustomer(body, { partial: true });

  if (data.phone && data.phone !== doc.phone) await ensurePhoneFree(data.phone, doc._id);
  if (body.agent !== undefined && req.user.role === 'manager') {
    const agent = await resolveActiveAgent(body.agent);
    data.agent = agent._id;
  }

  doc.set(data);
  await doc.save();
  await doc.populate('agent', 'name');
  res.json({ success: true, data: { customer: present(doc) } });
});

const deleteCustomer = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Customer, req.params.id, req.user);
  const [openDeal, pendingViewing] = await Promise.all([
    Opportunity.exists({ customer: doc._id, deleted: false, stage: { $in: OPEN_STAGES } }),
    Viewing.exists({ customer: doc._id, status: { $in: ACTIVE_VIEWING } }),
  ]);
  if (openDeal || pendingViewing) {
    throw new ApiError(409, 'Khách còn cơ hội hoặc lịch xem đang mở, không thể xóa');
  }

  doc.deleted = true;
  await doc.save();
  res.json({ success: true, message: 'Đã xóa hồ sơ khách' });
});

const matchesForCustomer = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Customer, req.params.id, req.user);
  const result = await matchProperties(doc, req.user);

  res.json({
    success: true,
    data: {
      criteriaCount: result.criteriaCount,
      matches: result.matches.map((m) => ({
        property: summaryOf(m.property),
        score: m.score,
        reasons: m.reasons,
      })),
    },
  });
});

const addInteraction = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Customer, req.params.id, req.user);
  const data = validateInteraction(req.body || {});

  doc.interactions.push({ ...data, byName: req.user.name, at: new Date() });
  doc.lastContactAt = new Date();
  await doc.save();
  await doc.populate('agent', 'name');
  res.status(201).json({ success: true, data: { customer: present(doc) } });
});

module.exports = {
  listCustomers,
  createCustomer,
  getCustomer,
  updateCustomer,
  deleteCustomer,
  matchesForCustomer,
  addInteraction,
};