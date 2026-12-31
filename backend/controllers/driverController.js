const DriverProfile = require('../models/DriverProfile');
const Ride = require('../models/Ride');
const socketHandler = require('../socket');

/**
 * GET /api/driver/profile
 */
exports.getProfile = async (req, res) => {
  try {
    const profile = await DriverProfile.findOne({ userId: req.user._id })
      .populate('userId', 'name email phone isApproved isBlocked');

    if (!profile) return res.status(404).json({ message: 'Driver profile not found.' });

    res.json({ profile });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get profile.', error: err.message });
  }
};

/**
 * POST /api/driver/toggle-online
 */
exports.toggleOnline = async (req, res) => {
  try {
    if (!req.user.isApproved) {
      return res.status(403).json({ message: 'Account not yet approved by admin.' });
    }

    const profile = await DriverProfile.findOne({ userId: req.user._id });
    if (!profile) return res.status(404).json({ message: 'Driver profile not found.' });

    profile.isOnline = !profile.isOnline;
    // Update location if provided
    if (req.body.lat && req.body.lng) {
      profile.location = { lat: req.body.lat, lng: req.body.lng };
    }
    await profile.save();

    // Notify admin of driver status change
    socketHandler.emitToAdmin('driverStatusChanged', {
      driverId: req.user._id,
      isOnline: profile.isOnline,
      location: profile.location,
    });

    res.json({ isOnline: profile.isOnline, message: `You are now ${profile.isOnline ? 'online' : 'offline'}.` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to toggle status.', error: err.message });
  }
};

/**
 * POST /api/driver/rides/:rideId/accept
 * Driver accepts a ride request
 */
exports.acceptRide = async (req, res) => {
  try {
    const profile = await DriverProfile.findOne({ userId: req.user._id, isOnline: true });
    if (!req.user.isApproved || !profile) return res.status(403).json({ message: 'Driver unavailable or not approved.' });
    const candidate = await Ride.findById(req.params.rideId);
    const { findEligibleDrivers } = require('../services/matchingService');
    if (!candidate || !(await findEligibleDrivers(candidate.pickup, candidate.vehicleType)).some(p => String(p.userId._id) === String(req.user._id))) return res.status(403).json({ message: 'Not eligible for this ride.' });
    // Atomic update: only succeeds if the ride is STILL 'requested' and unassigned
    const ride = await Ride.findOneAndUpdate(
      { _id: req.params.rideId, status: 'requested', driverId: null },
      { $set: { status: 'otp_pending', driverId: req.user._id } },
      { new: true }
    ).populate('riderId', 'name email phone');

    if (!ride) {
      return res.status(400).json({ message: 'Ride is no longer available or already accepted by another driver.' });
    }

    ride.status = 'otp_pending';
    await ride.save();

    const driverProfile = await DriverProfile.findOne({ userId: req.user._id });

    // Notify rider
    socketHandler.emitToRider(String(ride.riderId._id), 'rideAccepted', {
      rideId: ride._id,
      driver: {
        _id: req.user._id,
        name: req.user.name,
        phone: req.user.phone,
        vehicleType: driverProfile?.vehicleType,
        vehicleModel: driverProfile?.vehicleModel,
        licensePlate: driverProfile?.licensePlate,
        score: driverProfile?.score,
        location: driverProfile?.location,
      },
    });

    socketHandler.emitToAdmin('rideAccepted', { rideId: ride._id, driverId: req.user._id });

    // Notify all OTHER drivers that the ride was taken so it disappears from their screens
    socketHandler.emitToAllDriversExcept(req.user._id, 'rideTaken', { rideId: ride._id });

    res.json({ message: 'Ride accepted.', ride });
  } catch (err) {
    res.status(500).json({ message: 'Failed to accept ride.', error: err.message });
  }
};

/**
 * POST /api/driver/rides/:rideId/reject
 */
exports.rejectRide = async (req, res) => {
  try {
    // In the broadcast model, rejecting just means this driver ignores the request.
    // We don't modify the ride in the database because other drivers might still accept it.
    res.json({ message: 'Ride dismissed.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to dismiss ride.', error: err.message });
  }
};

/**
 * GET /api/driver/pending-ride
 * Get the driver's currently assigned pending ride (if any)
 */
exports.getPendingRide = async (req, res) => {
  try {
    const ride = await Ride.findOne({
      driverId: req.user._id,
      status: { $in: ['matched', 'otp_pending', 'active'] },
    })
      .populate('riderId', 'name email phone')
      ;

    res.json({ ride: ride || null });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get pending ride.', error: err.message });
  }
};
