const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { isObjectId } = require('../utils/refs');
const { validateProfile } = require('../validators/crm.validator');
const { validateNewAgent, validatePassword } = require('../validators/user.validator');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function publicUser(u) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email || null,
    phone: u.phone || null,
    role: u.role,
    active: u.active,
    createdAt: u.createdAt,
  };
}

function requireId(id) {
  if (!isObjectId(id)) throw new ApiError(400, 'Mã không đúng định dạng');
}

// Danh sách đầy đủ cho quản lý
const listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  const q = String(req.query.q || '').trim();
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: re }, { email: re }, { phone: re }];
  }
  if (req.query.role === 'manager' || req.query.role === 'agent') filter.role = req.query.role;

  const users = await User.find(filter).sort({ role: 1, name: 1 });
  res.json({ success: true, data: { items: users.map(publicUser) } });
});

// Danh sách môi giới để chọn khi giao việc
const listAgents = asyncHandler(async (req, res) => {
  const agents = await User.find({ role: 'agent', active: true }).select('name').sort({ name: 1 });
  res.json({
    success: true,
    data: { agents: agents.map((a) => ({ id: String(a._id), name: a.name })) },
  });
});

const createAgent = asyncHandler(async (req, res) => {
  const data = validateNewAgent(req.body || {});

  const exists = await User.exists({ [data.id.type]: data.id.value });
  if (exists) throw new ApiError(409, 'Email hoặc số điện thoại này đã có tài khoản');

  const user = await User.create({
    name: data.name,
    [data.id.type]: data.id.value,
    passwordHash: await bcrypt.hash(data.password, 10),
    role: 'agent',
  });
  res.status(201).json({ success: true, data: { user: publicUser(user) } });
});

// Khóa hoặc mở khóa tài khoản, đổi tên hiển thị. Không cho khóa chính mình.
const updateUser = asyncHandler(async (req, res) => {
  requireId(req.params.id);
  const body = req.body || {};
  const update = {};

  if (body.active !== undefined) {
    if (typeof body.active !== 'boolean') {
      throw new ApiError(400, 'Thông tin chưa hợp lệ', { active: 'Giá trị phải là true hoặc false' });
    }
    if (body.active === false && String(req.params.id) === String(req.user._id)) {
      throw new ApiError(409, 'Không thể khóa tài khoản đang đăng nhập');
    }
    update.active = body.active;
  }

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (name.length < 2 || name.length > 60) {
      throw new ApiError(400, 'Thông tin chưa hợp lệ', { name: 'Tên cần từ 2 đến 60 ký tự' });
    }
    update.name = name;
  }

  const user = await User.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!user) throw new ApiError(404, 'Không tìm thấy tài khoản');
  res.json({ success: true, data: { user: publicUser(user) } });
});

// Quản lý đặt mật khẩu mới cho tài khoản. Tài khoản bị khóa sẽ không gọi được API nữa.
const resetPassword = asyncHandler(async (req, res) => {
  requireId(req.params.id);
  const password = validatePassword(req.body || {});

  const user = await User.findByIdAndUpdate(req.params.id, {
    passwordHash: await bcrypt.hash(password, 10),
  });
  if (!user) throw new ApiError(404, 'Không tìm thấy tài khoản');

  res.json({ success: true, message: `Đã đặt lại mật khẩu cho ${user.name}` });
});

const updateMe = asyncHandler(async (req, res) => {
  const data = validateProfile(req.body || {});
  const user = await User.findByIdAndUpdate(req.user._id, data, { new: true });
  res.json({ success: true, data: { user: publicUser(user) } });
});

module.exports = { listUsers, listAgents, createAgent, updateUser, resetPassword, updateMe };