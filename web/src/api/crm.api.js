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

export const viewingApi = {
  list: (params) => api.get('/viewings', { params }),
  get: (id) => api.get(`/viewings/${id}`),
  create: (data) => api.post('/viewings', data),
  update: (id, data) => api.patch(`/viewings/${id}`, data),
  setStatus: (id, data) => api.patch(`/viewings/${id}/status`, data),
};

export const opportunityApi = {
  list: (params) => api.get('/opportunities', { params }),
  create: (data) => api.post('/opportunities', data),
  setStage: (id, data) => api.patch(`/opportunities/${id}/stage`, data),
};

export const feedbackApi = {
  list: (params) => api.get('/feedback', { params }),
  create: (data) => api.post('/feedback', data),
  markRead: (id) => api.patch(`/feedback/${id}/read`),
};

export const dashboardApi = {
  summary: () => api.get('/dashboard'),
};