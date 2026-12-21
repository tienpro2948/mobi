import api from './client';

export const viewingApi = {
  list: (params) => api.get('/viewings', { params }),
  get: (id) => api.get(`/viewings/${id}`),
  create: (data) => api.post('/viewings', data),
  setStatus: (id, data) => api.patch(`/viewings/${id}/status`, data),
};