import api from './client';

export const appApi = {
  androidInfo: () => api.get('/app/android'),
};