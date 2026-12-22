const KEY = 'ps_theme';

// Ưu tiên lựa chọn đã lưu, nếu chưa có thì theo cài đặt sáng hoặc tối của máy
export function getTheme() {
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Đổi màu giao diện và báo cho biểu đồ đọc lại bảng màu
export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  window.dispatchEvent(new Event('themechange'));
}

export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  localStorage.setItem(KEY, next);
  applyTheme(next);
  return next;
}