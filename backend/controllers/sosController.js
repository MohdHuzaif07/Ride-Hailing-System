const User = require('../models/User');
const SosAlert = require('../models/SosAlert');
const Ride = require('../models/Ride');
const socketHandler = require('../socket');
const { dispatchSosSms } = require('../services/smsService');

/**
 * POST /api/sos/trigger
 * Rider triggers SOS during active ride
 */
exports.triggerSos = async (req, res) => {
  try {
    const { rideId, location, message } = req.body;

    const ride = await Ride.findById(rideId)
      .populate('riderId', 'name email phone')
      .populate('driverId', 'name email phone');

    if (!ride) return res.status(404).json({ message: 'Ride not found.' });
    if (String(ride.riderId._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your ride.' });
    }

    if (!['matched', 'otp_pending', 'active'].includes(ride.status)) return res.status(409).json({ message: 'SOS is unavailable for this ride state; contact emergency services directly.' });
    const validLocation = location && Number.isFinite(location.lat) && Number.isFinite(location.lng) && Math.abs(location.lat) <= 90 && Math.abs(location.lng) <= 180;
    const alert = await SosAlert.create({
      rideId,
      riderId: req.user._id,
      driverId: ride.driverId?._id || null,
      location: validLocation ? location : { lat: 0, lng: 0 },
      message: message || 'Emergency SOS triggered',
    });

    // Real-time push to admin room via Socket.IO
    socketHandler.emitToAdmin('sosAlert', {
      alertId: alert._id,
      riderId: req.user._id,
      riderName: ride.riderId.name,
      riderPhone: ride.riderId.phone,
      driverId: ride.driverId?._id,
      driverName: ride.driverId?.name,
      rideId,
      location: alert.location,
      message: alert.message,
      timestamp: alert.createdAt,
    });

    res.status(201).json({ alert, contactNotification: 'not_configured', message: 'SOS recorded. Admin notification attempted; SMS not configured. Contact emergency services directly if in danger.' });
  } catch (err) {
    console.error('triggerSos error:', err);
    res.status(500).json({ message: 'Failed to trigger SOS.', error: err.message });
  }
};

/**
 * GET /api/sos/alerts
 * Admin: get all SOS alerts
 */
exports.getAllSosAlerts = async (req, res) => {
  try {
    const alerts = await SosAlert.find()
      .populate('riderId', 'name email phone')
      .populate('driverId', 'name email')
      .populate('rideId', 'pickup dropoff status')
      .sort({ createdAt: -1 });

    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch alerts.', error: err.message });
  }
};
