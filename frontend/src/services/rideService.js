import api from './authService';

export const rideService = {
  requestRide: async (payload) => {
    const res = await api.post('/rides/request', payload);
    return res.data;
  },
  getRide: async (rideId) => {
    const res = await api.get(`/rides/${rideId}`);
    return res.data;
  },
  getRideOtp: async (rideId) => {
    const res = await api.get(`/rides/${rideId}/otp`);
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
  cancelRide: async (rideId) => {
    const res = await api.post(`/rides/${rideId}/cancel`);
    return res.data;
  },
  getMyRides: async () => {
    const res = await api.get('/rides/history/me');
    return res.data;
  },
  shareRide: async (rideId) => {
    const res = await api.post(`/rides/${rideId}/share`);
    return res.data;
  },
};
