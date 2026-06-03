const router = require('express').Router();
const ctrl = require('../controllers/taskController');
const { authenticate, requirePermission, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/stats', requireRole('Admin', 'Manager'), ctrl.getStats);
router.get('/', requirePermission('tasks:read'), ctrl.getAll);
router.get('/:id', requirePermission('tasks:read'), ctrl.getById);
router.post('/', requirePermission('tasks:write'), ctrl.create);
router.put('/:id', requirePermission('tasks:update'), ctrl.update);
router.delete('/:id', requireRole('Admin'), ctrl.remove);

module.exports = router;
