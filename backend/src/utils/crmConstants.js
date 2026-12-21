const VIEWING_STATUS = ['pending', 'confirmed', 'done', 'cancelled', 'no_show'];

const VIEWING_LABELS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  done: 'Đã xem',
  cancelled: 'Đã hủy',
  no_show: 'Khách vắng mặt',
};

// Lịch còn hiệu lực, dùng để kiểm tra trùng giờ
const ACTIVE_VIEWING = ['pending', 'confirmed'];

const VIEWING_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['done', 'no_show', 'cancelled'],
  done: [],
  cancelled: [],
  no_show: [],
};

const VIEWING_ACTIONS = ['confirmed', 'done', 'cancelled', 'no_show'];

const STAGES = ['received', 'consulting', 'viewed', 'deposit', 'closed', 'lost'];
const FINAL_STAGES = ['closed', 'lost'];
const OPEN_STAGES = STAGES.filter((s) => !FINAL_STAGES.includes(s));
const LOST_REASONS = ['price_high', 'chose_other', 'customer_withdrew', 'other'];

// Giai đoạn giao dịch làm đổi trạng thái căn trên mặt bằng
const STAGE_TO_PROPERTY_STATUS = { deposit: 'deposit', closed: 'sold' };

const INTERESTS = ['high', 'medium', 'low'];
const INTERACTION_TYPES = ['call', 'message', 'visit', 'note'];

module.exports = {
  VIEWING_STATUS,
  VIEWING_LABELS,
  ACTIVE_VIEWING,
  VIEWING_TRANSITIONS,
  VIEWING_ACTIONS,
  STAGES,
  FINAL_STAGES,
  OPEN_STAGES,
  LOST_REASONS,
  STAGE_TO_PROPERTY_STATUS,
  INTERESTS,
  INTERACTION_TYPES,
};