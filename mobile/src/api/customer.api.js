import api from './client';

export const customerApi = {
  list: (params) => api.get('/customers', { params }),
  get: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.patch(`/customers/${id}`, data),
  remove: (id) => api.delete(`/customers/${id}`),
  matches: (id) => api.get(`/customers/${id}/matches`),
  addInteraction: (id, data) => api.post(`/customers/${id}/interactions`, data),
};