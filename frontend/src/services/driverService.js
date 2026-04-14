import api from './authService';

export const driverService = {
  getProfile: async () => {
    const res = await api.get('/driver/profile');
    return res.data;
  },
  toggleOnline: async (location) => {
    const res = await api.post('/driver/toggle-online', location || {});
    return res.data;
  },
  acceptRide: async (rideId) => {
    const res = await api.post(`/driver/rides/${rideId}/accept`);
    return res.data;
  },
  rejectRide: async (rideId) => {
    const res = await api.post(`/driver/rides/${rideId}/reject`);
    return res.data;
  },
  getPendingRide: async () => {
    const res = await api.get('/driver/pending-ride');
    return res.data;
  },
  startRide: async (rideId, otp) => {
    const res = await api.post(`/rides/${rideId}/start`, { otp });
    return res.data;
  },
  endRide: async (rideId) => {
    const res = await api.post(`/rides/${rideId}/end`);
    return res.data;
  },
};

export const feedbackService = {
  submit: async (payload) => {
    const res = await api.post('/feedback', payload);
    return res.data;
  },
  getForRide: async (rideId) => {
    const res = await api.get(`/feedback/ride/${rideId}`);
    return res.data;
  },
};

export const sosService = {
  trigger: async (payload) => {
    const res = await api.post('/sos/trigger', payload);
    return res.data;
  },
};

export const paymentService = {
  getByRide: async (rideId) => {
    const res = await api.get(`/payment/ride/${rideId}`);
    return res.data;
  },
  confirm: async (paymentId, method) => {
    const res = await api.post(`/payment/${paymentId}/confirm`, { method });
    return res.data;
  },
  getMyHistory: async () => {
    const res = await api.get('/payment/my-history');
    return res.data;
  },
};
