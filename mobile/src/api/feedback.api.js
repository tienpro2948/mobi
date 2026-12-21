import api from './client';

export const feedbackApi = {
  list: (params) => api.get('/feedback', { params }),
  create: (data) => api.post('/feedback', data),
};