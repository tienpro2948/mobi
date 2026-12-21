const ApiError = require('../utils/ApiError');
const { PROPERTY_TYPES } = require('../utils/propertyConstants');
const {
  INTERESTS,
  INTERACTION_TYPES,
  LOST_REASONS,
  STAGES,
  VIEWING_ACTIONS,
} = require('../utils/crmConstants');
const { isObjectId } = require('../utils/refs');
const { normalizePhone } = require('../utils/identifier');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const has = (body, key) => Object.prototype.hasOwnProperty.call(body, key);
const text = (value) => (value === undefined || value === null ? '' : String(value).trim());
const num = (value) => (value === '' || value === undefined || value === null ? NaN : Number(value));

function raise(errors) {
  if (Object.keys(errors).length > 0) throw new ApiError(400, 'Thông tin chưa hợp lệ', errors);
}

function parseDate(value) {
  if (value === undefined || value === null || value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseDuration(value, errors) {
  const minutes = num(value);
  if (Number.isInteger(minutes) && minutes >= 15 && minutes <= 240) return minutes;
  errors.durationMin = 'Thời lượng từ 15 đến 240 phút';
  return null;
}

// Số tiền không âm, để trống thì coi là 0
function optionalMoney(value, errors, key, message) {
  if (value === undefined || value === null || value === '') return 0;
  const amount = num(value);
  if (Number.isFinite(amount) && amount >= 0) return Math.round(amount);
  errors[key] = message;
  return 0;
}

function validateCustomer(body = {}, { partial = false } = {}) {
  const errors = {};
  const out = {};
  const need = (key) => !partial || has(body, key);

  if (need('name')) {
    const name = text(body.name);
    if (name.length >= 2 && name.length <= 80) out.name = name;
    else errors.name = 'Tên cần từ 2 đến 80 ký tự';
  }

  if (need('phone')) {
    const phone = normalizePhone(text(body.phone));
    if (phone) out.phone = phone;
    else errors.phone = 'Số điện thoại cần đủ 10 số, ví dụ 0901 234 567';
  }

  if (has(body, 'email')) {
    const email = text(body.email).toLowerCase();
    if (!email || EMAIL_RE.test(email)) out.email = email;
    else errors.email = 'Email chưa đúng, ví dụ ten@gmail.com';
  }

  for (const key of ['budgetMin', 'budgetMax']) {
    if (has(body, key)) out[key] = optionalMoney(body[key], errors, key, 'Ngân sách phải là số không âm');
  }
  if (out.budgetMin && out.budgetMax && out.budgetMin > out.budgetMax) {
    errors.budgetMax = 'Ngân sách tối đa phải lớn hơn tối thiểu';
  }

  if (has(body, 'districts')) {
    if (Array.isArray(body.districts)) {
      out.districts = [...new Set(body.districts.map((d) => text(d)).filter(Boolean))].slice(0, 10);
    } else {
      errors.districts = 'Khu vực phải là danh sách';
    }
  }

  if (has(body, 'types')) {
    if (Array.isArray(body.types) && body.types.every((t) => PROPERTY_TYPES.includes(t))) {
      out.types = [...new Set(body.types)];
    } else {
      errors.types = 'Loại hình không hợp lệ';
    }
  }

  if (has(body, 'bedrooms')) {
    const beds = num(body.bedrooms);
    if (Number.isInteger(beds) && beds >= 0 && beds <= 20) out.bedrooms = beds;
    else errors.bedrooms = 'Số phòng ngủ từ 0 đến 20';
  }

  if (has(body, 'note')) out.note = text(body.note).slice(0, 1000);

  raise(errors);
  return out;
}

function validateInteraction(body = {}) {
  const errors = {};
  if (!INTERACTION_TYPES.includes(body.type)) errors.type = 'Chọn loại tương tác trong danh sách';
  raise(errors);
  return { type: body.type, note: text(body.note).slice(0, 500) };
}

function validateViewingCreate(body = {}) {
  const errors = {};
  if (!isObjectId(body.customerId)) errors.customerId = 'Chọn khách hàng';
  if (!isObjectId(body.propertyId)) errors.propertyId = 'Chọn bất động sản';

  const when = parseDate(body.scheduledAt);
  if (!when) errors.scheduledAt = 'Chọn ngày giờ xem nhà';
  else if (when.getTime() < Date.now() - 5 * 60000) errors.scheduledAt = 'Lịch xem không được ở quá khứ';

  const durationMin = body.durationMin === undefined ? 60 : parseDuration(body.durationMin, errors);
  raise(errors);

  return {
    customerId: body.customerId,
    propertyId: body.propertyId,
    scheduledAt: when,
    durationMin,
    meetingPoint: text(body.meetingPoint).slice(0, 200),
  };
}

function validateViewingUpdate(body = {}) {
  const errors = {};
  const out = {};
  if (has(body, 'scheduledAt')) {
    const when = parseDate(body.scheduledAt);
    if (when) out.scheduledAt = when;
    else errors.scheduledAt = 'Ngày giờ không hợp lệ';
  }
  if (has(body, 'durationMin')) out.durationMin = parseDuration(body.durationMin, errors);
  if (has(body, 'meetingPoint')) out.meetingPoint = text(body.meetingPoint).slice(0, 200);
  raise(errors);
  return out;
}

function validateViewingStatus(body = {}) {
  const errors = {};
  if (!VIEWING_ACTIONS.includes(body.status)) errors.status = 'Trạng thái không hợp lệ';
  const cancelReason = text(body.cancelReason).slice(0, 300);
  if (body.status === 'cancelled' && cancelReason.length < 3) {
    errors.cancelReason = 'Nhập lý do hủy lịch';
  }
  raise(errors);
  return { status: body.status, cancelReason };
}

function validateOpportunityCreate(body = {}) {
  const errors = {};
  if (!isObjectId(body.customerId)) errors.customerId = 'Chọn khách hàng';
  if (!isObjectId(body.propertyId)) errors.propertyId = 'Chọn bất động sản';
  const expectedPrice = optionalMoney(body.expectedPrice, errors, 'expectedPrice', 'Giá dự kiến không hợp lệ');
  raise(errors);
  return {
    customerId: body.customerId,
    propertyId: body.propertyId,
    expectedPrice,
    note: text(body.note).slice(0, 500),
  };
}

function validateStage(body = {}) {
  const errors = {};
  if (!STAGES.includes(body.stage)) errors.stage = 'Chọn giai đoạn trong danh sách';
  const lostReason = text(body.lostReason);
  if (lostReason && !LOST_REASONS.includes(lostReason)) {
    errors.lostReason = 'Lý do mất cơ hội không hợp lệ';
  }
  raise(errors);
  return { stage: body.stage, lostReason };
}

function validateFeedback(body = {}) {
  const errors = {};
  if (!isObjectId(body.viewingId)) errors.viewingId = 'Chọn lịch xem nhà';
  if (!INTERESTS.includes(body.interest)) errors.interest = 'Chọn mức quan tâm';
  const offerPrice = optionalMoney(body.offerPrice, errors, 'offerPrice', 'Giá khách đề nghị không hợp lệ');
  raise(errors);
  return {
    viewingId: body.viewingId,
    interest: body.interest,
    offerPrice,
    comment: text(body.comment).slice(0, 1000),
    nextStep: text(body.nextStep).slice(0, 300),
  };
}

function validateProfile(body = {}) {
  const errors = {};
  const name = text(body.name);
  if (name.length < 2 || name.length > 60) errors.name = 'Tên cần từ 2 đến 60 ký tự';
  raise(errors);
  return { name };
}

module.exports = {
  validateCustomer,
  validateInteraction,
  validateViewingCreate,
  validateViewingUpdate,
  validateViewingStatus,
  validateOpportunityCreate,
  validateStage,
  validateFeedback,
  validateProfile,
};