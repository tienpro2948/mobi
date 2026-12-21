export const ROLE_LABELS = { manager: 'Quản lý', agent: 'Môi giới' };

export const PROPERTY_TYPE_LABELS = {
  chung_cu: 'Chung cư',
  nha_pho: 'Nhà phố',
  nha_pho_kinh_doanh: 'Nhà phố kinh doanh',
  biet_thu: 'Biệt thự',
};

export const VIEWING_LABELS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  done: 'Đã xem',
  cancelled: 'Đã hủy',
  no_show: 'Khách vắng mặt',
};

export const INTERACTION_LABELS = {
  call: 'Cuộc gọi',
  message: 'Tin nhắn',
  visit: 'Gặp mặt',
  note: 'Ghi chú',
};

export const STAGE_LABELS = {
  received: 'Tiếp nhận',
  consulting: 'Đang tư vấn',
  viewed: 'Đã xem',
  deposit: 'Đặt cọc',
  closed: 'Chốt',
  lost: 'Mất',
};

export const OPEN_STAGES = ['received', 'consulting', 'viewed', 'deposit'];

export const INTEREST_LABELS = { high: 'Cao', medium: 'Trung bình', low: 'Thấp' };

export const DURATION_OPTIONS = [30, 60, 90, 120];