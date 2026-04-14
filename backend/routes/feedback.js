const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const {
  submitFeedback,
  getFeedbackForRide,
  getDriverFeedback,
} = require('../controllers/feedbackController');

router.use(protect);

router.post('/', restrictTo('rider'), submitFeedback);
router.get('/ride/:rideId', getFeedbackForRide);
router.get('/driver/:driverId', restrictTo('admin'), getDriverFeedback);

module.exports = router;
