const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const Property = require('../models/Property');
const Customer = require('../models/Customer');
const Viewing = require('../models/Viewing');
const Opportunity = require('../models/Opportunity');
const Feedback = require('../models/Feedback');

const DAY = 24 * 60 * 60 * 1000;

// Mốc giờ tính từ hôm nay, ví dụ at(-3, 10) là 10 giờ sáng của 3 ngày trước
function at(days, hour) {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function run() {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(`Đã kết nối MongoDB: ${mongoose.connection.name}`);

  if (await Customer.exists({ phone: '0912000001' })) {
    console.log('Đã có dữ liệu mẫu CRM, bỏ qua.');
    return;
  }

  const lan = await User.findOne({ email: 'moigioi@gmail.com' });
  const bds001 = await Property.findOne({ code: 'BDS-001' });
  const bds002 = await Property.findOne({ code: 'BDS-002' });
  if (!lan || !bds001 || !bds002) {
    throw new Error('Thiếu tài khoản hoặc bất động sản mẫu. Chạy npm run seed trước.');
  }

  const an = await Customer.create({
    name: 'Nguyễn Văn An',
    phone: '0912000001',
    email: 'an.demo@gmail.com',
    budgetMin: 5e9,
    budgetMax: 8e9,
    districts: ['Khu đông'],
    types: ['nha_pho'],
    bedrooms: 3,
    note: 'Cần nhà gần trường học.',
    agent: lan._id,
    interactions: [{ type: 'call', note: 'Hẹn xem nhà cuối tuần', byName: lan.name, at: at(-2, 9) }],
    lastContactAt: at(-2, 9),
  });

  const binh = await Customer.create({
    name: 'Trần Thị Bình',
    phone: '0912000002',
    budgetMin: 10e9,
    budgetMax: 15e9,
    districts: ['Khu trung tâm'],
    types: ['chung_cu'],
    bedrooms: 2,
    agent: lan._id,
    lastContactAt: at(-3, 10),
  });

  // Buổi xem đã hoàn thành kèm phản hồi
  const pastViewing = await Viewing.create({
    customer: binh._id,
    property: bds002._id,
    agent: lan._id,
    scheduledAt: at(-3, 10),
    durationMin: 60,
    meetingPoint: 'Sảnh Tòa A',
    status: 'done',
  });

  await Feedback.create({
    viewing: pastViewing._id,
    customer: binh._id,
    property: bds002._id,
    agent: lan._id,
    interest: 'high',
    offerPrice: 11.5e9,
    comment: 'Thích view và tầng cao, hỏi về phí quản lý.',
    nextStep: 'Gửi bảng phí quản lý và hẹn xem lại lần hai.',
  });

  await Opportunity.create({
    customer: binh._id,
    property: bds002._id,
    agent: lan._id,
    stage: 'viewed',
    expectedPrice: 12e9,
    stageHistory: [
      { from: '', to: 'received', byName: lan.name, at: at(-6, 8) },
      { from: 'received', to: 'consulting', byName: lan.name, at: at(-5, 8) },
      { from: 'consulting', to: 'viewed', byName: lan.name, at: at(-3, 11) },
    ],
  });

  // Lịch xem sắp tới để thử kiểm tra trùng giờ
  await Viewing.create({
    customer: an._id,
    property: bds001._id,
    agent: lan._id,
    scheduledAt: at(1, 9),
    durationMin: 60,
    meetingPoint: 'Trước nhà số 12',
    status: 'confirmed',
  });

  await Opportunity.create({
    customer: an._id,
    property: bds001._id,
    agent: lan._id,
    stage: 'consulting',
    expectedPrice: 6.5e9,
  });

  console.log('Xong dữ liệu mẫu CRM: 2 khách, 2 lịch xem, 1 phản hồi, 2 cơ hội.');
}

run()
  .catch((err) => {
    console.error('Seed CRM lỗi:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());