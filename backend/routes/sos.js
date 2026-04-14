const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const { triggerSos, getAllSosAlerts } = require('../controllers/sosController');

router.use(protect);

router.post('/trigger', restrictTo('rider'), triggerSos);
router.get('/alerts', restrictTo('admin'), getAllSosAlerts);

module.exports = router;
