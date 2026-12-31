const Payment = require('../models/Payment');
const Ride = require('../models/Ride');

/**
 * GET /api/payment/ride/:rideId
 */
exports.getPaymentByRide = async (req, res) => {
  try {
    const payment = await Payment.findOne({ rideId: req.params.rideId })
      .populate('riderId', 'name email')
      .populate('driverId', 'name email');

    if (!payment) return res.status(404).json({ message: 'Payment record not found.' });

    // Authorize: only rider, driver involved, or admin can view
    const userId = String(req.user._id);
    if (
      req.user.role !== 'admin' &&
      String(payment.riderId._id) !== userId &&
      String(payment.driverId._id) !== userId
    ) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    res.json({ payment });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get payment.', error: err.message });
  }
};

/**
 * POST /api/payment/:id/confirm
 * Rider confirms payment method (simulated)
 */
exports.confirmPayment = async (req, res) => {
  try {
    const { method } = req.body;
    const validMethods = ['cash'];

    if (!validMethods.includes(method)) {
      return res.status(400).json({ message: 'Only cash confirmation is available; electronic payments are not integrated.' });
    }

    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, riderId: req.user._id, status: 'pending' },
      {
        method,
        status: 'completed',
        paidAt: new Date(),
        transactionRef: `TXN${Date.now()}`,
      },
      { new: true }
    );

    if (!payment) return res.status(404).json({ message: 'Payment not found.' });

    res.json({ payment, message: `Payment of ₹${payment.amount} confirmed via ${method}.` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to confirm payment.', error: err.message });
  }
};

/**
 * GET /api/payment/my-history
 */
exports.getMyPayments = async (req, res) => {
  try {
    const query =
      req.user.role === 'rider'
        ? { riderId: req.user._id }
        : { driverId: req.user._id };

    const payments = await Payment.find(query)
      .populate('rideId', 'pickup dropoff vehicleType createdAt')
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({ payments });
  } catch (err) {
    res.status(500).json({ message: 'Failed to get payment history.', error: err.message });
  }
};
