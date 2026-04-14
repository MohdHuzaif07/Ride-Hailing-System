const router = require('express').Router();
const { protect, restrictTo } = require('../middleware/auth');
const {
  getStats,
  getAllDrivers,
  getOnlineDrivers,
  approveDriver,
  blockDriver,
  unblockDriver,
  removeDriver,
  getAllRides,
  getSosAlerts,
  resolveSos,
} = require('../controllers/adminController');

router.use(protect, restrictTo('admin'));

router.get('/stats', getStats);
router.get('/drivers', getAllDrivers);
router.get('/drivers/online', getOnlineDrivers);
router.post('/drivers/:id/approve', approveDriver);
router.post('/drivers/:id/block', blockDriver);
router.post('/drivers/:id/unblock', unblockDriver);
router.delete('/drivers/:id', removeDriver);
router.get('/rides', getAllRides);
router.get('/sos-alerts', getSosAlerts);
router.post('/sos-alerts/:id/resolve', resolveSos);

module.exports = router;
