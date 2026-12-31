const Feedback = require('../models/Feedback');
const DriverProfile = require('../models/DriverProfile');
const Ride = require('../models/Ride');
const User = require('../models/User');

/**
 * POST /api/feedback
 * Rider submits feedback after ride completion
 */
exports.submitFeedback = async (req, res) => {
  try {
    const { rideId, rating, hadIssue, issueTypes, comment } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride) return res.status(404).json({ message: 'Ride not found.' });
    if (String(ride.riderId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This is not your ride.' });
    }
    if (ride.status !== 'completed') {
      return res.status(400).json({ message: 'Feedback only allowed for completed rides.' });
    }

    // Check for duplicate feedback
    const existing = await Feedback.findOne({ rideId });
    if (existing) {
      return res.status(400).json({ message: 'Feedback already submitted for this ride.' });
    }

    const feedback = await Feedback.create({
      rideId,
      riderId: req.user._id,
      driverId: ride.driverId,
      rating: rating || 5,
      hadIssue: hadIssue || false,
      issueTypes: hadIssue ? (issueTypes || []) : [],
      comment: comment || '',
    });

    // Update driver scoring if there was an issue
    if (hadIssue) {
      const profile = await DriverProfile.findOne({ userId: ride.driverId });
      if (profile) {
        profile.negative_feedback_count += 1;
        profile.recalculateScore();
        await profile.save();

        // Automatic ban rule: If rating falls below 10% (0.1)
        if (profile.score < 0.1) {
          const driverUser = await User.findById(ride.driverId);
          if (driverUser && !driverUser.isBlocked) {
            driverUser.isBlocked = true;
            await driverUser.save();
            
            // Force offline
            profile.isOnline = false;
            await profile.save();
            
            console.log(`[SYSTEM] Driver ${driverUser.name} auto-banned for rating dropping below 10%.`);
          }
        }
      }
    }

    res.status(201).json({ feedback, message: 'Feedback submitted successfully.' });
  } catch (err) {
    console.error('submitFeedback error:', err);
    res.status(500).json({ message: 'Failed to submit feedback.', error: err.message });
  }
};

/**
 * GET /api/feedback/ride/:rideId
 */
exports.getFeedbackForRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.rideId);
    if (!ride) return res.status(404).json({ message: 'Ride not found.' });
    if (req.user.role !== 'admin' && ![String(ride.riderId), String(ride.driverId)].includes(String(req.user._id))) return res.status(403).json({ message: 'Access denied.' });
    const feedback = await Feedback.findOne({ rideId: req.params.rideId });
    res.json({ feedback: feedback || null });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get feedback.', error: err.message });
  }
};

/**
 * GET /api/feedback/driver/:driverId
 * Admin view
 */
exports.getDriverFeedback = async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ driverId: req.params.driverId })
      .populate('riderId', 'name email')
      .populate('rideId', 'createdAt pickup dropoff')
      .sort({ createdAt: -1 });

    res.json({ feedbacks });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get driver feedback.', error: err.message });
  }
};
