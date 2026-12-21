const Viewing = require('../models/Viewing');
const Customer = require('../models/Customer');
const Property = require('../models/Property');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination } = require('../utils/pagination');
const { brief, isObjectId } = require('../utils/refs');
const {
  VIEWING_STATUS,
  VIEWING_LABELS,
  ACTIVE_VIEWING,
  VIEWING_TRANSITIONS,
} = require('../utils/crmConstants');
const { scopeFor, loadForUser, resolveActiveAgent } = require('../services/access.service');
const { assertNoConflict } = require('../services/scheduling.service');
const {
  validateViewingCreate,
  validateViewingUpdate,
  validateViewingStatus,
} = require('../validators/crm.validator');

const MIN_MS = 60000;
const POPULATE = [
  { path: 'customer', select: 'name phone' },
  { path: 'property', select: 'code title' },
  { path: 'agent', select: 'name' },
];

function present(v) {
  return {
    id: String(v._id),
    status: v.status,
    statusLabel: VIEWING_LABELS[v.status],
    scheduledAt: v.scheduledAt,
    durationMin: v.durationMin,
    endAt: v.endAt,
    meetingPoint: v.meetingPoint || '',
    cancelReason: v.cancelReason || '',
    customer: brief(v.customer, ['name', 'phone']),
    property: brief(v.property, ['code', 'title']),
    agent: brief(v.agent, ['name']),
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  };
}

function buildFilter(query, user) {
  const filter = { deleted: false, ...scopeFor(user) };
  if (VIEWING_STATUS.includes(query.status)) filter.status = query.status;
  if (isObjectId(query.customerId)) filter.customer = query.customerId;
  if (isObjectId(query.propertyId)) filter.property = query.propertyId;
  if (user.role === 'manager' && isObjectId(query.agent)) filter.agent = query.agent;

  const range = {};
  const from = new Date(query.from);
  const to = new Date(query.to);
  if (query.from && !Number.isNaN(from.getTime())) range.$gte = from;
  if (query.to && !Number.isNaN(to.getTime())) range.$lt = to;
  if (Object.keys(range).length > 0) filter.scheduledAt = range;

  return filter;
}

const listViewings = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query, req.user);
  const { page, limit, skip } = parsePagination(req.query);
  const direction = req.query.order === 'desc' ? -1 : 1;

  const [docs, total] = await Promise.all([
    Viewing.find(filter).populate(POPULATE).sort({ scheduledAt: direction }).skip(skip).limit(limit),
    Viewing.countDocuments(filter),
  ]);

  res.json({ success: true, data: { items: docs.map(present), total, page, limit } });
});

const createViewing = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const data = validateViewingCreate(body);
  const customer = await loadForUser(Customer, data.customerId, req.user);
  const property = await loadForUser(Property, data.propertyId, req.user);

  if (property.status === 'sold') {
    throw new ApiError(409, 'Căn này đã bán, không đặt lịch xem được');
  }

  let agentId = customer.agent;
  if (req.user.role === 'agent') {
    agentId = req.user._id;
  } else if (body.agent) {
    agentId = (await resolveActiveAgent(body.agent))._id;
  }

  const start = data.scheduledAt;
  const end = new Date(start.getTime() + data.durationMin * MIN_MS);
  await assertNoConflict({ agentId, propertyId: property._id, start, end });

  const doc = await Viewing.create({
    customer: customer._id,
    property: property._id,
    agent: agentId,
    scheduledAt: start,
    durationMin: data.durationMin,
    meetingPoint: data.meetingPoint,
    status: 'pending',
  });

  // Lịch xem đầu tiên của căn đang bán thì căn chuyển sang "Đã hẹn xem"
  if (property.status === 'available') {
    property.statusHistory.push({ from: 'available', to: 'reserved', byName: `${req.user.name} (lịch xem)` });
    property.status = 'reserved';
    await property.save();
  }

  customer.lastContactAt = new Date();
  await customer.save();

  await doc.populate(POPULATE);
  res.status(201).json({ success: true, data: { viewing: present(doc) } });
});

const getViewing = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Viewing, req.params.id, req.user);
  await doc.populate(POPULATE);
  res.json({ success: true, data: { viewing: present(doc) } });
});

const updateViewing = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Viewing, req.params.id, req.user);
  if (!ACTIVE_VIEWING.includes(doc.status)) {
    throw new ApiError(409, 'Chỉ đổi được lịch đang chờ hoặc đã xác nhận');
  }

  const data = validateViewingUpdate(req.body || {});
  const timeChanged = Boolean(data.scheduledAt) && data.scheduledAt.getTime() !== doc.scheduledAt.getTime();
  if (timeChanged && data.scheduledAt.getTime() < Date.now()) {
    throw new ApiError(400, 'Thông tin chưa hợp lệ', { scheduledAt: 'Lịch xem không được ở quá khứ' });
  }

  if (timeChanged || data.durationMin) {
    const start = data.scheduledAt || doc.scheduledAt;
    const duration = data.durationMin || doc.durationMin;
    const end = new Date(start.getTime() + duration * MIN_MS);
    await assertNoConflict({
      agentId: doc.agent,
      propertyId: doc.property,
      start,
      end,
      excludeId: doc._id,
    });
  }

  doc.set(data);
  await doc.save();
  await doc.populate(POPULATE);
  res.json({ success: true, data: { viewing: present(doc) } });
});

const changeViewingStatus = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Viewing, req.params.id, req.user);
  const { status, cancelReason } = validateViewingStatus(req.body || {});

  if (!(VIEWING_TRANSITIONS[doc.status] || []).includes(status)) {
    throw new ApiError(
      409,
      `Không chuyển được lịch từ "${VIEWING_LABELS[doc.status]}" sang "${VIEWING_LABELS[status]}"`
    );
  }

  doc.status = status;
  if (status === 'cancelled') doc.cancelReason = cancelReason;
  await doc.save();
  await doc.populate(POPULATE);
  res.json({ success: true, data: { viewing: present(doc) } });
});

module.exports = {
  listViewings,
  createViewing,
  getViewing,
  updateViewing,
  changeViewingStatus,
};