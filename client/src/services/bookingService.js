import api from './api';

export const bookingService = {
  async availability(resourceId, date) {
    const { data } = await api.get('/bookings/availability', {
      params: { resourceId, date },
    });
    return data.data;
  },

  async create(payload) {
    const { data } = await api.post('/bookings', payload);
    return data.data.booking;
  },

  async my({ status, scope } = {}) {
    const { data } = await api.get('/bookings/my', { params: { status, scope } });
    return data.data.bookings;
  },

  async myStats() {
    const { data } = await api.get('/bookings/my/stats');
    return data.data;
  },

  async get(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data.data.booking;
  },

  async cancel(id, reason) {
    const { data } = await api.patch(`/bookings/${id}/cancel`, { reason });
    return data.data.booking;
  },

  async reschedule(id, payload) {
    const { data } = await api.put(`/bookings/${id}`, payload);
    return data.data.booking;
  },

  // Admin
  async all(params = {}) {
    const { data } = await api.get('/bookings', { params });
    return data.data.bookings;
  },

  async adminStats() {
    const { data } = await api.get('/admin/stats');
    return data.data;
  },
};
