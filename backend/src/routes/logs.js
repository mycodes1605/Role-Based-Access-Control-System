const router = require('express').Router();
const ctrl = require('../controllers/logController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('Admin'));

router.get('/', ctrl.getAll);
router.get('/stats', ctrl.getStats);

module.exports = router;
