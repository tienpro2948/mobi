import api from './client';

export const propertyApi = {
  list: (params) => api.get('/properties', { params }),
};