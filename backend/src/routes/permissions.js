const router = require('express').Router();
const ctrl = require('../controllers/permissionController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/modules', ctrl.getModules);
router.get('/', ctrl.getAll);
router.post('/', requireRole('Admin'), ctrl.create);
router.put('/:id', requireRole('Admin'), ctrl.update);
router.delete('/:id', requireRole('Admin'), ctrl.remove);

module.exports = router;
