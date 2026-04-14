import api from './authService';

export const adminService = {
  getStats: async () => {
    const res = await api.get('/admin/stats');
    return res.data;
  },
  getAllDrivers: async () => {
    const res = await api.get('/admin/drivers');
    return res.data;
  },
  getOnlineDrivers: async () => {
    const res = await api.get('/admin/drivers/online');
    return res.data;
  },
  approveDriver: async (userId) => {
    const res = await api.post(`/admin/drivers/${userId}/approve`);
    return res.data;
  },
  blockDriver: async (userId) => {
    const res = await api.post(`/admin/drivers/${userId}/block`);
    return res.data;
  },
  unblockDriver: async (userId) => {
    const res = await api.post(`/admin/drivers/${userId}/unblock`);
    return res.data;
  },
  removeDriver: async (userId) => {
    const res = await api.delete(`/admin/drivers/${userId}`);
    return res.data;
  },
  getAllRides: async (status) => {
    const params = status ? { status } : {};
    const res = await api.get('/admin/rides', { params });
    return res.data;
  },
  getSosAlerts: async () => {
    const res = await api.get('/admin/sos-alerts');
    return res.data;
  },
  resolveSos: async (alertId) => {
    const res = await api.post(`/admin/sos-alerts/${alertId}/resolve`);
    return res.data;
  },
  getDriverFeedback: async (driverId) => {
    const res = await api.get(`/feedback/driver/${driverId}`);
    return res.data;
  },
};
