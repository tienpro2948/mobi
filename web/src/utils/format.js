export function formatPrice(vnd) {
  if (vnd === null || vnd === undefined || vnd === '') return '';
  if (vnd >= 1e9) return `${(vnd / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  return `${Math.round(vnd / 1e6).toLocaleString('vi-VN')} triệu`;
}

export function formatBudget(min, max) {
  if (!min && !max) return 'Chưa có';
  if (min && max) return `${formatPrice(min)} đến ${formatPrice(max)}`;
  if (max) return `Tối đa ${formatPrice(max)}`;
  return `Từ ${formatPrice(min)}`;
}

export function formatArea(m2) {
  return `${Number(m2).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} m²`;
}

export function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso) {
  if (!iso) return '';
  return `${formatTime(iso)} ${formatDate(iso)}`;
}

// Đổi giá VND sang tỷ đồng để hiển thị trong ô nhập
export function toBillions(vnd) {
  if (!vnd) return '';
  return String(Number((vnd / 1e9).toFixed(2)));
}

// Đổi tỷ đồng nhập vào sang VND để gửi lên máy chủ
export function billionsToVnd(value) {
  const n = Number(value);
  return n > 0 ? Math.round(n * 1e9) : 0;
}

// Giá trị cho ô chọn ngày giờ, theo giờ địa phương
export function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value) {
  return value ? new Date(value).toISOString() : '';
}

// Thứ hai là đầu tuần
export function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function weekdayLabel(date) {
  const s = date.toLocaleDateString('vi-VN', { weekday: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}