const router = require('express').Router();
const ctrl = require('../controllers/roleController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', requireRole('Admin'), ctrl.create);
router.put('/:id', requireRole('Admin'), ctrl.update);
router.delete('/:id', requireRole('Admin'), ctrl.remove);

module.exports = router;
