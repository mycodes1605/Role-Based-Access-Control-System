const router = require('express').Router();
const multer = require('multer');
const ctrl = require('../controllers/userController');
const { authenticate, requireRole } = require('../middleware/auth');

const upload = multer({ dest: 'uploads/' });

router.use(authenticate);

router.get('/', requireRole('Admin', 'Manager'), ctrl.getAll);
router.get('/:id', requireRole('Admin', 'Manager'), ctrl.getById);
router.post('/', requireRole('Admin'), ctrl.create);
router.put('/:id', requireRole('Admin'), ctrl.update);
router.delete('/:id', requireRole('Admin'), ctrl.remove);
router.post('/:id/unlock', requireRole('Admin'), ctrl.unlock);
router.post('/bulk-upload', requireRole('Admin'), upload.single('file'), ctrl.bulkUpload);

module.exports = router;
