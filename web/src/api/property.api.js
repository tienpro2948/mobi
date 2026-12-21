import api from './client';

export const propertyApi = {
  list: (params) => api.get('/properties', { params }),
  plan: () => api.get('/properties/plan'),
  get: (id) => api.get(`/properties/${id}`),
  create: (data) => api.post('/properties', data),
  update: (id, data) => api.patch(`/properties/${id}`, data),
  remove: (id) => api.delete(`/properties/${id}`),
  setStatus: (id, status) => api.patch(`/properties/${id}/status`, { status }),
  uploadImages: (id, files) => {
    const form = new FormData();
    files.forEach((file) => form.append('images', file));
    return api.post(`/properties/${id}/images`, form);
  },
  removeImage: (id, imageId) => api.delete(`/properties/${id}/images/${imageId}`),
};