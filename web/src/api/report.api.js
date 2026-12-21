import api from './client';

export const reportApi = {
  summary: (params) => api.get('/reports/summary', { params }),
};