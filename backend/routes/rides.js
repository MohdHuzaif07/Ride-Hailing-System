const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const {
  requestRide,
  getRide,
  startRide,
  endRide,
  cancelRide,
  getMyRides,
  getRideOtp,
  shareRide,
} = require('../controllers/rideController');

router.use(protect);

router.post('/request', restrictTo('rider'), requestRide);
router.get('/history/me', getMyRides);
router.get('/:id', getRide);
router.get('/:id/otp', restrictTo('rider'), getRideOtp);
router.post('/:id/start', restrictTo('driver'), startRide);
router.post('/:id/end', restrictTo('driver'), endRide);
router.post('/:id/cancel', cancelRide);
router.post('/:id/share', restrictTo('rider'), shareRide);

module.exports = router;
