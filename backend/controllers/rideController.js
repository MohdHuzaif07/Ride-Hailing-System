const crypto = require('crypto');
const Ride = require('../models/Ride');
const User = require('../models/User');
const DriverProfile = require('../models/DriverProfile');
const Payment = require('../models/Payment');
const { findEligibleDrivers, calculateFare, generateOTP, haversineDistance } = require('../services/matchingService');
const socketHandler = require('../socket');
const { dispatchShareRideSms } = require('../services/smsService');

/**
 * POST /api/rides/request
 * Rider requests a new ride
 */
exports.requestRide = async (req, res) => {
  try {
    const { pickup, dropoff, vehicleType } = req.body;

    if (![pickup, dropoff].every(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180)) {
      return res.status(400).json({ message: 'Pickup and dropoff coordinates are required.' });
    }

    // Find ALL eligible drivers and broadcast — first to accept wins
    const eligibleDrivers = await findEligibleDrivers(pickup, vehicleType);
    if (eligibleDrivers.length === 0) {
      return res.status(404).json({ message: 'No drivers available nearby. Try again shortly.' });
    }

    const distanceKm = haversineDistance(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
    const fareBreakdown = calculateFare(distanceKm, vehicleType);
    const otp = generateOTP();
    const shareToken = crypto.randomBytes(12).toString('hex');

    // status = 'requested', driverId = null — not assigned yet
    const ride = await Ride.create({
      riderId: req.user._id,
      driverId: null,
      pickup,
      dropoff,
      vehicleType,
      status: 'requested',
      otp,
      distanceKm: parseFloat(distanceKm.toFixed(2)),
      fare: fareBreakdown.total,
      shareToken,
    });

    // Broadcast to ALL eligible drivers — race to accept
    const ridePayload = {
      rideId: ride._id,
      pickup,
      dropoff,
      vehicleType,
      fare: fareBreakdown.total,
      distanceKm: ride.distanceKm,
      riderId: req.user._id,
      riderName: req.user.name,
    };

    eligibleDrivers.forEach((profile) => {
      socketHandler.emitToDriver(String(profile.userId._id), 'rideRequest', ridePayload);
    });

    // Return ride to rider — NO driver details yet (none assigned)
    const rideObj = ride.toObject();
    delete rideObj.otp;

    res.status(201).json({
      ride: rideObj,
      fareBreakdown,
      driversNotified: eligibleDrivers.length,
    });
  } catch (err) {
    console.error('requestRide error:', err);
    res.status(500).json({ message: 'Failed to request ride.', error: err.message });
  }
};

/**
 * GET /api/rides/:id
 */
exports.getRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('riderId', 'name email phone')
      .populate('driverId', 'name email phone');

    if (!ride) return res.status(404).json({ message: 'Ride not found.' });

    // Only rider, driver, or admin can view
    const userId = String(req.user._id);
    if (
      req.user.role !== 'admin' &&
      String(ride.riderId._id) !== userId &&
      String(ride.driverId?._id) !== userId
    ) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    res.json({ ride });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get ride.', error: err.message });
  }
};

/**
 * POST /api/rides/:id/start
 * Driver starts ride after OTP verification
 */
exports.startRide = async (req, res) => {
  try {
    const { otp } = req.body;
    const ride = await Ride.findById(req.params.id).select('+otp');

    if (!ride) return res.status(404).json({ message: 'Ride not found.' });
    if (String(ride.driverId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your ride.' });
    }
    if (ride.status !== 'otp_pending' && ride.status !== 'matched') {
      return res.status(400).json({ message: `Cannot start ride in status: ${ride.status}` });
    }
    if (ride.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP.' });
    }

    ride.status = 'active';
    ride.startTime = new Date();
    await ride.save();

    socketHandler.emitToRider(String(ride.riderId), 'rideStarted', {
      rideId: ride._id,
      message: 'Your ride has started!',
    });

    socketHandler.emitToAdmin('rideStarted', { rideId: ride._id });

    const safeRide = ride.toObject(); delete safeRide.otp;
    res.json({ message: 'Ride started successfully.', ride: safeRide });
  } catch (err) {
    res.status(500).json({ message: 'Failed to start ride.', error: err.message });
  }
};

/**
 * POST /api/rides/:id/end
 * Driver ends the ride
 */
exports.endRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) return res.status(404).json({ message: 'Ride not found.' });
    if (String(ride.driverId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your ride.' });
    }
    if (ride.status !== 'active') {
      return res.status(400).json({ message: 'Ride is not active.' });
    }

    ride.status = 'completed';
    ride.endTime = new Date();
    await ride.save();

    // Recalculate fare (in case actual distance differs)
    const fareBreakdown = calculateFare(ride.distanceKm, ride.vehicleType);

    // Create payment record
    const payment = await Payment.create({
      rideId: ride._id,
      riderId: ride.riderId,
      driverId: ride.driverId,
      amount: fareBreakdown.total,
      breakdown: {
        baseFare: fareBreakdown.baseFare,
        distanceFare: fareBreakdown.distanceFare,
        tax: fareBreakdown.tax,
        discount: 0,
      },
      status: 'pending',
    });

    // Increment driver's total rides
    await DriverProfile.findOneAndUpdate(
      { userId: ride.driverId },
      [{ $set: { total_rides: { $add: ['$total_rides', 1] } } }, { $set: { score: { $divide: [{ $subtract: ['$total_rides', '$negative_feedback_count'] }, '$total_rides'] } } }, { $set: { zone: { $switch: { branches: [{ case: { $gte: ['$score', 0.8] }, then: 'GREEN' }, { case: { $gte: ['$score', 0.6] }, then: 'YELLOW' }], default: 'RED' } } } }]
    );

    socketHandler.emitToRider(String(ride.riderId), 'rideEnded', {
      rideId: ride._id,
      fare: fareBreakdown.total,
      fareBreakdown,
      message: 'You have reached your destination!',
    });

    socketHandler.emitToAdmin('rideEnded', { rideId: ride._id });

    res.json({ message: 'Ride completed.', ride, payment, fareBreakdown });
  } catch (err) {
    res.status(500).json({ message: 'Failed to end ride.', error: err.message });
  }
};

/**
 * POST /api/rides/:id/cancel
 */
exports.cancelRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: 'Ride not found.' });

    const userId = String(req.user._id);
    if (String(ride.riderId) !== userId && String(ride.driverId) !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const cancellableStatuses = ['requested', 'matched', 'otp_pending'];
    if (!cancellableStatuses.includes(ride.status)) {
      return res.status(400).json({ message: 'Ride cannot be cancelled at this stage.' });
    }

    ride.status = 'cancelled';
    await ride.save();

    // Notify both parties
    if (ride.driverId) {
      socketHandler.emitToDriver(String(ride.driverId), 'rideCancelled', { rideId: ride._id });
    } else {
      // If it's still broadcasting (nobody accepted yet), notify all drivers to clear it
      socketHandler.emitToAllDrivers('rideCancelled', { rideId: ride._id });
    }
    socketHandler.emitToRider(String(ride.riderId), 'rideCancelled', { rideId: ride._id });

    res.json({ message: 'Ride cancelled.', ride });
  } catch (err) {
    res.status(500).json({ message: 'Failed to cancel ride.', error: err.message });
  }
};

/**
 * GET /api/rides/history/me
 */
exports.getMyRides = async (req, res) => {
  try {
    const query =
      req.user.role === 'rider'
        ? { riderId: req.user._id }
        : { driverId: req.user._id };

    const rides = await Ride.find(query)
      .sort({ createdAt: -1 })
      .populate('riderId', 'name email')
      .populate('driverId', 'name email')
      .limit(50);

    res.json({ rides });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get rides.', error: err.message });
  }
};

/**
 * GET /api/rides/:id/otp
 * Rider retrieves OTP for their active ride
 */
exports.getRideOtp = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id).select('+otp');
    if (!ride) return res.status(404).json({ message: 'Ride not found.' });
    if (String(ride.riderId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your ride.' });
    }
    if (!['matched', 'otp_pending'].includes(ride.status)) return res.status(409).json({ message: 'OTP unavailable for this ride state.' });
    res.json({ otp: ride.otp });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get OTP.', error: err.message });
  }
};

/**
 * POST /api/rides/:id/share
 */
exports.shareRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('driverId', 'name')
      .populate('riderId', 'name');

    if (!ride) return res.status(404).json({ message: 'Ride not found.' });

    if (String(ride.riderId._id) !== String(req.user._id)) return res.status(403).json({ message: 'Not your ride.' });
    const user = await User.findById(req.user._id);
    if (!user.emergencyContacts || user.emergencyContacts.length === 0) {
      return res.status(400).json({ message: 'No emergency contacts found. Please add them in your profile.' });
    }

    // Fire and forget simulated SMS dispatch
    return res.status(503).json({ message: 'SMS sharing is not configured. No message was sent.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to share ride.', error: err.message });
  }
};
