const pad = (n) => String(n).padStart(2, '0');

// Nhóm hàng nghìn kiểu Việt Nam: 1.250.000
export function groupThousands(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatPrice(vnd) {
  if (vnd === null || vnd === undefined || vnd === '') return '';
  if (vnd >= 1e9) {
    const billions = Number((vnd / 1e9).toFixed(2));
    return `${String(billions).replace('.', ',')} tỷ`;
  }
  return `${groupThousands(vnd / 1e6)} triệu`;
}

export function formatBudget(min, max) {
  if (!min && !max) return 'Chưa có';
  if (min && max) return `${formatPrice(min)} đến ${formatPrice(max)}`;
  if (max) return `Tối đa ${formatPrice(max)}`;
  return `Từ ${formatPrice(min)}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateTime(iso) {
  if (!iso) return '';
  return `${formatTime(iso)} ${formatDate(iso)}`;
}

// Ngày dạng dd/mm/yyyy cho ô nhập
export function dateInputOf(iso) {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// Ghép ngày dd/mm/yyyy và giờ HH:mm thành Date theo giờ máy. Trả về null nếu sai định dạng.
export function parseDateTime(dateText, timeText) {
  const d = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(dateText).trim());
  const t = /^(\d{1,2}):(\d{2})$/.exec(String(timeText).trim());
  if (!d || !t) return null;

  const day = Number(d[1]);
  const month = Number(d[2]);
  const hour = Number(t[1]);
  const minute = Number(t[2]);
  if (hour > 23 || minute > 59) return null;

  const date = new Date(Number(d[3]), month - 1, day, hour, minute, 0, 0);
  // Chặn ngày không có thật như 31/02
  if (date.getDate() !== day || date.getMonth() !== month - 1) return null;
  return date;
}

export function toBillions(vnd) {
  if (!vnd) return '';
  return String(Number((vnd / 1e9).toFixed(2)));
}

export function billionsToVnd(value) {
  const n = Number(String(value).replace(',', '.'));
  return n > 0 ? Math.round(n * 1e9) : 0;
}