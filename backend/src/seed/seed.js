const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const Property = require('../models/Property');

const SEED_USERS = [
  { name: 'Quản lý Minh', email: 'quanly@gmail.com', phone: '0900000001', password: 'Quanly@2026', role: 'manager' },
  { name: 'Môi giới Lan', email: 'moigioi@gmail.com', phone: '0900000002', password: 'Moigioi@2026', role: 'agent' },
];

// Vị trí lot khớp với mặt bằng: A1 đến C3, ô A3 để trống cho cần cẩu
const SEED_PROPERTIES = [
  { code: 'BDS-001', title: 'Nhà phố 3 tầng, hẻm xe hơi', type: 'nha_pho', district: 'Khu đông', address: '12 đường số 3', area: 85, bedrooms: 4, direction: 'Nam', price: 6.8e9, lot: { col: 0, row: 0 }, ridge: 'x', status: 'available', agent: true },
  { code: 'BDS-002', title: 'Căn hộ tầng cao, view thoáng', type: 'chung_cu', district: 'Khu trung tâm', address: 'Tòa A, tầng 18', area: 72, bedrooms: 2, direction: 'Đông', price: 12.5e9, lot: { col: 1, row: 0 }, ridge: 'x', status: 'reserved', agent: true },
  { code: 'BDS-003', title: 'Nhà phố kinh doanh mặt tiền', type: 'nha_pho_kinh_doanh', district: 'Khu trung tâm', address: '45 đường lớn', area: 60, bedrooms: 0, direction: 'Tây', price: 9.2e9, lot: { col: 0, row: 1 }, ridge: 'x', status: 'available', agent: false },
  { code: 'BDS-004', title: 'Căn hộ cao cấp, tầng 25', type: 'chung_cu', district: 'Khu trung tâm', address: 'Tòa B, tầng 25', area: 96, bedrooms: 3, direction: 'Bắc', price: 18e9, lot: { col: 1, row: 1 }, ridge: 'x', status: 'deposit', agent: true },
  { code: 'BDS-005', title: 'Nhà phố liền kề, mặt ngõ', type: 'nha_pho', district: 'Khu tây', address: '7 ngõ 22', area: 70, bedrooms: 3, direction: 'Đông Nam', price: 5.6e9, lot: { col: 2, row: 1 }, ridge: 'y', status: 'available', agent: false },
  { code: 'BDS-006', title: 'Biệt thự có sân vườn', type: 'biet_thu', district: 'Khu nam', address: 'Lô 9, khu biệt thự', area: 220, bedrooms: 5, direction: 'Tây Nam', price: 22e9, lot: { col: 0, row: 2 }, ridge: 'x', status: 'sold', agent: false },
  { code: 'BDS-007', title: 'Nhà phố 2 tầng, sổ hồng riêng', type: 'nha_pho', district: 'Khu tây', address: '3 đường số 8', area: 64, bedrooms: 3, direction: 'Bắc', price: 4.9e9, lot: { col: 1, row: 2 }, ridge: 'x', status: 'available', agent: true },
  { code: 'BDS-008', title: 'Biệt thự song lập', type: 'biet_thu', district: 'Khu nam', address: 'Lô 14, khu biệt thự', area: 180, bedrooms: 4, direction: 'Đông', price: 14e9, lot: { col: 2, row: 2 }, ridge: 'x', status: 'reserved', agent: false },
];

async function seed() {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(`Đã kết nối MongoDB: ${mongoose.connection.name}`);

  for (const u of SEED_USERS) {
    if (await User.exists({ email: u.email })) {
      console.log(`Đã có tài khoản: ${u.email}`);
      continue;
    }
    await User.create({
      name: u.name,
      email: u.email,
      phone: u.phone,
      passwordHash: await bcrypt.hash(u.password, 10),
      role: u.role,
    });
    console.log(`Đã tạo tài khoản: ${u.email} (${u.role})`);
  }

  const agentUser = await User.findOne({ email: 'moigioi@gmail.com' });

  for (const p of SEED_PROPERTIES) {
    const { agent, ...fields } = p;
    if (await Property.exists({ code: p.code })) {
      console.log(`Đã có bất động sản: ${p.code}`);
      continue;
    }
    await Property.create({ ...fields, agent: agent && agentUser ? agentUser._id : null });
    console.log(`Đã tạo bất động sản: ${p.code}`);
  }

  await mongoose.disconnect();
  console.log('Xong seed.');
}

seed().catch((err) => {
  console.error('Seed lỗi:', err.message);
  process.exit(1);
});