const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const {
  getProfile,
  toggleOnline,
  acceptRide,
  rejectRide,
  getPendingRide,
} = require('../controllers/driverController');

router.use(protect, restrictTo('driver'));

router.get('/profile', getProfile);
router.post('/toggle-online', toggleOnline);
router.get('/pending-ride', getPendingRide);
router.post('/rides/:rideId/accept', acceptRide);
router.post('/rides/:rideId/reject', rejectRide);

module.exports = router;
