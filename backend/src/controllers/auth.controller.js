const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseIdentifier, checkPassword } = require('../utils/identifier');

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email || null,
    phone: user.phone || null,
    role: user.role,
  };
}

function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

const login = asyncHandler(async (req, res) => {
  const id = parseIdentifier(req.body.identifier);
  const password = String(req.body.password || '');
  if (!id || !password) {
    throw new ApiError(400, 'Nhập email hoặc số điện thoại và mật khẩu');
  }

  const user = await User.findOne({ [id.type]: id.value }).select('+passwordHash');
  const matched = user && (await user.comparePassword(password));
  if (!matched) {
    throw new ApiError(401, 'Thông tin đăng nhập chưa đúng');
  }
  if (!user.active) {
    throw new ApiError(403, 'Tài khoản đã bị khóa, hãy liên hệ quản lý');
  }

  res.json({ success: true, data: { token: signToken(user), user: publicUser(user) } });
});

const register = asyncHandler(async (req, res) => {
  const id = parseIdentifier(req.body.identifier);
  const name = String(req.body.name || '').trim();
  const password = String(req.body.password || '');

  if (!id) throw new ApiError(400, 'Email hoặc số điện thoại chưa đúng');
  if (name.length < 2) throw new ApiError(400, 'Tên hiển thị cần ít nhất 2 ký tự');

  const rules = checkPassword(password);
  if (!Object.values(rules).every(Boolean)) {
    throw new ApiError(400, 'Mật khẩu chưa đủ điều kiện', rules);
  }

  const taken = await User.exists({ [id.type]: id.value });
  if (taken) throw new ApiError(409, 'Email hoặc số điện thoại này đã có tài khoản');

  const user = await User.create({
    name,
    [id.type]: id.value,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'agent',
  });

  res.status(201).json({ success: true, data: { token: signToken(user), user: publicUser(user) } });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } });
});

module.exports = { login, register, me };