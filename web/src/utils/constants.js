export const APP_NAME = 'Mặt bằng';

export const ROLES = { MANAGER: 'manager', AGENT: 'agent' };

export const ROLE_LABELS = {
  manager: 'Quản lý',
  agent: 'Môi giới',
};

export const TOKEN_KEY = 'ps_token';

export const STATUS_LABELS = {
  available: 'Đang bán',
  reserved: 'Đã hẹn xem',
  deposit: 'Đã đặt cọc',
  sold: 'Đã bán',
};

export const PROPERTY_TYPE_LABELS = {
  chung_cu: 'Chung cư',
  nha_pho: 'Nhà phố',
  nha_pho_kinh_doanh: 'Nhà phố kinh doanh',
  biet_thu: 'Biệt thự',
};

export const DIRECTIONS = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Nam', 'Đông Bắc', 'Tây Nam', 'Tây Bắc'];

export const LOT_OPTIONS = [
  { col: 0, row: 0, label: 'A1' },
  { col: 1, row: 0, label: 'A2' },
  { col: 0, row: 1, label: 'B1' },
  { col: 1, row: 1, label: 'B2' },
  { col: 2, row: 1, label: 'B3' },
  { col: 0, row: 2, label: 'C1' },
  { col: 1, row: 2, label: 'C2' },
  { col: 2, row: 2, label: 'C3' },
];

export const VIEWING_LABELS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  done: 'Đã xem',
  cancelled: 'Đã hủy',
  no_show: 'Khách vắng mặt',
};

export const DURATION_OPTIONS = [30, 60, 90, 120];

export const STAGE_LABELS = {
  received: 'Tiếp nhận',
  consulting: 'Đang tư vấn',
  viewed: 'Đã xem',
  deposit: 'Đặt cọc',
  closed: 'Chốt',
  lost: 'Mất',
};

export const STAGES = Object.keys(STAGE_LABELS);
export const OPEN_STAGES = ['received', 'consulting', 'viewed', 'deposit'];
export const FINAL_STAGES = ['closed', 'lost'];

export const LOST_REASON_LABELS = {
  price_high: 'Giá cao',
  chose_other: 'Chọn căn khác',
  customer_withdrew: 'Khách rút lui',
  other: 'Lý do khác',
};

export const INTEREST_LABELS = {
  high: 'Cao',
  medium: 'Trung bình',
  low: 'Thấp',
};

export const INTERACTION_LABELS = {
  call: 'Cuộc gọi',
  message: 'Tin nhắn',
  visit: 'Gặp mặt',
  note: 'Ghi chú',
};

export const NAV_ITEMS = [
  { to: '/', label: 'Tổng quan', roles: [ROLES.MANAGER, ROLES.AGENT] },
  { to: '/properties', label: 'Bất động sản', roles: [ROLES.MANAGER, ROLES.AGENT] },
  { to: '/customers', label: 'Khách hàng', roles: [ROLES.MANAGER, ROLES.AGENT] },
  { to: '/viewings', label: 'Lịch xem nhà', roles: [ROLES.MANAGER, ROLES.AGENT] },
  { to: '/pipeline', label: 'Pipeline giao dịch', roles: [ROLES.MANAGER, ROLES.AGENT] },
  { to: '/feedback', label: 'Nhật ký phản hồi', roles: [ROLES.MANAGER, ROLES.AGENT] },
  { to: '/reports', label: 'Báo cáo', roles: [ROLES.MANAGER] },
  { to: '/users', label: 'Người dùng', roles: [ROLES.MANAGER] },
  { to: '/android', label: 'Tải app Android', roles: [ROLES.MANAGER, ROLES.AGENT] },
];