import axios from 'axios';
import { TOKEN_KEY } from '../utils/constants';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

// Đường dẫn ảnh do backend trả về, ví dụ /uploads/properties/...
export function assetUrl(path) {
  return path && path.startsWith('http') ? path : `${API_ORIGIN}${path}`;
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  if (!error.response) {
    return `Không kết nối được máy chủ tại ${API_URL}. Kiểm tra backend đã chạy chưa.`;
  }
  return error.response.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
}

export default api;