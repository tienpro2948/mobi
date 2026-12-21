import api from './client';

export const userApi = {
  list: (params) => api.get('/users', { params }),
  agents: () => api.get('/users/agents'),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.patch(`/users/${id}`, data),
  resetPassword: (id, password) => api.post(`/users/${id}/reset-password`, { password }),
};