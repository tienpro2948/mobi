const fs = require('fs');
const path = require('path');
const Property = require('../models/Property');
const Viewing = require('../models/Viewing');
const Opportunity = require('../models/Opportunity');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination } = require('../utils/pagination');
const { brief, isObjectId } = require('../utils/refs');
const { lotLabel, toPlanLot } = require('../utils/planLayout');
const { STATUSES } = require('../utils/propertyConstants');
const { ACTIVE_VIEWING, OPEN_STAGES } = require('../utils/crmConstants');
const { validateProperty } = require('../validators/property.validator');
const { UPLOAD_DIR } = require('../middlewares/upload.middleware');
const { scopeFor, loadForUser, resolveActiveAgent } = require('../services/access.service');

const MAX_IMAGES = 12;
const LIST_FIELDS =
  'code title type district address area bedrooms direction price status ridge lot agent createdAt updatedAt';
const SORTS = {
  newest: { updatedAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function present(p) {
  const hasLot = Boolean(p.lot) && typeof p.lot.col === 'number';
  return {
    id: String(p._id),
    code: p.code,
    title: p.title,
    type: p.type,
    district: p.district,
    address: p.address,
    area: p.area,
    bedrooms: p.bedrooms,
    direction: p.direction,
    price: p.price,
    legalNote: p.legalNote,
    description: p.description,
    status: p.status,
    ridge: p.ridge,
    lot: hasLot ? { col: p.lot.col, row: p.lot.row, label: lotLabel(p.lot.col, p.lot.row) } : null,
    agent: brief(p.agent, ['name']),
    images: (p.images || []).map((img) => ({ id: String(img._id), url: img.url, name: img.name })),
    statusHistory: (p.statusHistory || []).map((h) => ({
      from: h.from,
      to: h.to,
      byName: h.byName,
      at: h.at,
    })),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function buildFilter(query, user) {
  const filter = { deleted: false, ...scopeFor(user) };

  if (STATUSES.includes(query.status)) filter.status = query.status;
  if (query.type) filter.type = String(query.type);
  if (query.district) filter.district = String(query.district);

  const min = Number(query.minPrice);
  const max = Number(query.maxPrice);
  if (min > 0 || max > 0) {
    filter.price = {};
    if (min > 0) filter.price.$gte = min;
    if (max > 0) filter.price.$lte = max;
  }

  const keyword = String(query.q || '').trim();
  if (keyword) {
    const re = new RegExp(escapeRegex(keyword), 'i');
    filter.$or = [{ code: re }, { title: re }, { address: re }, { district: re }];
  }

  if (user.role === 'manager' && isObjectId(query.agent)) filter.agent = query.agent;
  return filter;
}

// Mã căn là duy nhất, kể cả căn đã xóa mềm
async function ensureCodeFree(code, exceptId) {
  const filter = { code };
  if (exceptId) filter._id = { $ne: exceptId };
  if (await Property.exists(filter)) {
    throw new ApiError(409, 'Mã căn này đã được dùng', { code: 'Mã căn đã tồn tại' });
  }
}

async function ensureLotFree(lot, exceptId) {
  if (!lot) return;
  const filter = { deleted: false, 'lot.col': lot.col, 'lot.row': lot.row };
  if (exceptId) filter._id = { $ne: exceptId };
  if (await Property.exists(filter)) {
    throw new ApiError(409, 'Vị trí lô này đã có căn khác', { lot: 'Vị trí này đã có căn khác' });
  }
}

function removeFile(file) {
  fs.promises.unlink(file.path).catch(() => {});
}

const listProperties = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query, req.user);
  const { page, limit, skip } = parsePagination(req.query);
  const sortKey = Object.prototype.hasOwnProperty.call(SORTS, req.query.sort) ? req.query.sort : 'newest';

  const [docs, total] = await Promise.all([
    Property.find(filter)
      .select(LIST_FIELDS)
      .populate('agent', 'name')
      .sort(SORTS[sortKey])
      .skip(skip)
      .limit(limit),
    Property.countDocuments(filter),
  ]);

  res.json({ success: true, data: { items: docs.map(present), total, page, limit } });
});

const planProperties = asyncHandler(async (req, res) => {
  const docs = await Property.find({
    deleted: false,
    'lot.col': { $type: 'number' },
    ...scopeFor(req.user),
  }).select('code lot status type ridge price');

  res.json({ success: true, data: { lots: docs.map(toPlanLot) } });
});

const getProperty = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Property, req.params.id, req.user);
  await doc.populate('agent', 'name');
  res.json({ success: true, data: { property: present(doc) } });
});

const createProperty = asyncHandler(async (req, res) => {
  const data = validateProperty(req.body || {});
  await ensureCodeFree(data.code);
  await ensureLotFree(data.lot);
  data.agent = data.agent ? (await resolveActiveAgent(data.agent))._id : null;

  const doc = await Property.create(data);
  await doc.populate('agent', 'name');
  res.status(201).json({ success: true, data: { property: present(doc) } });
});

const updateProperty = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Property, req.params.id, req.user);
  const data = validateProperty(req.body || {}, { partial: true });
  delete data.status; // Trạng thái đổi qua API riêng để ghi lịch sử

  if (data.code) await ensureCodeFree(data.code, doc._id);
  if (data.lot !== undefined) await ensureLotFree(data.lot, doc._id);
  if (data.agent !== undefined) data.agent = data.agent ? (await resolveActiveAgent(data.agent))._id : null;

  doc.set(data);
  await doc.save();
  await doc.populate('agent', 'name');
  res.json({ success: true, data: { property: present(doc) } });
});

const deleteProperty = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Property, req.params.id, req.user);
  const [pendingViewing, openDeal] = await Promise.all([
    Viewing.exists({ property: doc._id, status: { $in: ACTIVE_VIEWING } }),
    Opportunity.exists({ property: doc._id, deleted: false, stage: { $in: OPEN_STAGES } }),
  ]);
  if (pendingViewing || openDeal) {
    throw new ApiError(409, 'Căn còn lịch xem hoặc cơ hội đang mở, không thể xóa');
  }

  doc.deleted = true;
  await doc.save();
  res.json({ success: true, message: 'Đã xóa bất động sản' });
});

const changeStatus = asyncHandler(async (req, res) => {
  const status = (req.body || {}).status;
  if (!STATUSES.includes(status)) {
    throw new ApiError(400, 'Trạng thái không hợp lệ', { status: 'Chọn trạng thái trong danh sách' });
  }

  const doc = await loadForUser(Property, req.params.id, req.user);
  if (doc.status !== status) {
    doc.statusHistory.push({ from: doc.status, to: status, byName: req.user.name });
    doc.status = status;
    await doc.save();
  }
  await doc.populate('agent', 'name');
  res.json({ success: true, data: { property: present(doc) } });
});

const uploadImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  try {
    const doc = await loadForUser(Property, req.params.id, req.user);
    if (files.length === 0) throw new ApiError(400, 'Chọn ít nhất một ảnh');
    if (doc.images.length + files.length > MAX_IMAGES) {
      throw new ApiError(400, `Mỗi căn tối đa ${MAX_IMAGES} ảnh`);
    }

    for (const file of files) {
      doc.images.push({ url: `/uploads/properties/${file.filename}`, name: file.originalname });
    }
    await doc.save();
    await doc.populate('agent', 'name');
    res.status(201).json({ success: true, data: { property: present(doc) } });
  } catch (err) {
    files.forEach(removeFile);
    throw err;
  }
});

const removeImage = asyncHandler(async (req, res) => {
  const doc = await loadForUser(Property, req.params.id, req.user);
  const image = doc.images.id(req.params.imageId);
  if (!image) throw new ApiError(404, 'Không tìm thấy ảnh');

  const filePath = path.join(UPLOAD_DIR, path.basename(image.url));
  doc.images.pull(image._id);
  await doc.save();
  fs.promises.unlink(filePath).catch(() => {});

  await doc.populate('agent', 'name');
  res.json({ success: true, data: { property: present(doc) } });
});

module.exports = {
  listProperties,
  planProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  changeStatus,
  uploadImages,
  removeImage,
};