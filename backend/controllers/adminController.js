const User = require('../models/User');
const DriverProfile = require('../models/DriverProfile');
const Ride = require('../models/Ride');
const SosAlert = require('../models/SosAlert');
const socketHandler = require('../socket');

/**
 * GET /api/admin/stats
 */
exports.getStats = async (req, res) => {
  try {
    const [totalDrivers, totalRiders, activeRides, pendingSosAlerts, redZoneDrivers] =
      await Promise.all([
        User.countDocuments({ role: 'driver' }),
        User.countDocuments({ role: 'rider' }),
        Ride.countDocuments({ status: { $in: ['active', 'otp_pending', 'matched'] } }),
        SosAlert.countDocuments({ isResolved: false }),
        DriverProfile.countDocuments({ zone: 'RED' }),
      ]);

    res.json({ totalDrivers, totalRiders, activeRides, pendingSosAlerts, redZoneDrivers });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get stats.', error: err.message });
  }
};

/**
 * GET /api/admin/drivers
 */
exports.getAllDrivers = async (req, res) => {
  try {
    const profiles = await DriverProfile.find()
      .populate('userId', 'name email phone isApproved isBlocked createdAt')
      .sort({ createdAt: -1 });

    res.json({ drivers: profiles });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get drivers.', error: err.message });
  }
};

/**
 * GET /api/admin/drivers/online
 * For live map
 */
exports.getOnlineDrivers = async (req, res) => {
  try {
    const drivers = await DriverProfile.find({ isOnline: true })
      .populate('userId', 'name email');

    res.json({ drivers });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get online drivers.', error: err.message });
  }
};

/**
 * POST /api/admin/drivers/:id/approve
 * id = DriverProfile userId
 */
exports.approveDriver = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isApproved: true },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: 'User not found.' });

    res.json({ message: 'Driver approved.', user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to approve driver.', error: err.message });
  }
};

/**
 * POST /api/admin/drivers/:id/block
 */
exports.blockDriver = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: true },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: 'User not found.' });

    // Force offline
    await DriverProfile.findOneAndUpdate({ userId: req.params.id }, { isOnline: false });

    res.json({ message: 'Driver blocked.', user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to block driver.', error: err.message });
  }
};

/**
 * POST /api/admin/drivers/:id/unblock
 */
exports.unblockDriver = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: false },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: 'User not found.' });

    res.json({ message: 'Driver unblocked.', user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to unblock driver.', error: err.message });
  }
};

/**
 * DELETE /api/admin/drivers/:id
 */
exports.removeDriver = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await DriverProfile.findOneAndDelete({ userId: req.params.id });

    res.json({ message: 'Driver removed.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove driver.', error: err.message });
  }
};

/**
 * GET /api/admin/rides
 */
exports.getAllRides = async (req, res) => {
  try {
    const { status, limit = 50 } = req.query;
    const query = status ? { status } : {};

    const rides = await Ride.find(query)
      .populate('riderId', 'name email')
      .populate('driverId', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({ rides });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get rides.', error: err.message });
  }
};

/**
 * GET /api/admin/sos-alerts
 */
exports.getSosAlerts = async (req, res) => {
  try {
    const alerts = await SosAlert.find()
      .populate('riderId', 'name email phone')
      .populate('driverId', 'name email phone')
      .populate('rideId', 'pickup dropoff status')
      .sort({ createdAt: -1 });

    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get SOS alerts.', error: err.message });
  }
};

/**
 * POST /api/admin/sos-alerts/:id/resolve
 */
exports.resolveSos = async (req, res) => {
  try {
    const alert = await SosAlert.findByIdAndUpdate(
      req.params.id,
      { isResolved: true, resolvedAt: new Date(), resolvedBy: req.user._id },
      { new: true }
    );
    if (!alert) return res.status(404).json({ message: 'Alert not found.' });

    socketHandler.emitToAdmin('sosResolved', { alertId: alert._id });

    res.json({ message: 'SOS alert resolved.', alert });
  } catch (err) {
    res.status(500).json({ message: 'Failed to resolve SOS.', error: err.message });
  }
};
