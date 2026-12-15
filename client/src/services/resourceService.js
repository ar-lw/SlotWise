import api from './api';

export const resourceService = {
  async list(params = {}) {
    const { data } = await api.get('/resources', { params });
    return data.data; // { resources, categories }
  },

  async get(id) {
    const { data } = await api.get(`/resources/${id}`);
    return data.data.resource;
  },

  async create(payload) {
    const { data } = await api.post('/resources', payload);
    return data.data.resource;
  },

  async update(id, payload) {
    const { data } = await api.put(`/resources/${id}`, payload);
    return data.data.resource;
  },

  async setStatus(id, isActive) {
    const { data } = await api.patch(`/resources/${id}/status`, { isActive });
    return data.data;
  },
};
