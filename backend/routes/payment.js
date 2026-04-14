const router = require('express').Router();
const { protect } = require('../middleware/auth');
const {
  getPaymentByRide,
  confirmPayment,
  getMyPayments,
} = require('../controllers/paymentController');

router.use(protect);

router.get('/my-history', getMyPayments);
router.get('/ride/:rideId', getPaymentByRide);
router.post('/:id/confirm', confirmPayment);

module.exports = router;
