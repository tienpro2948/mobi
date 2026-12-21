const express = require('express');
const c = require('../controllers/property.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const { uploadPropertyImages } = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', c.listProperties);
router.get('/plan', c.planProperties); // đặt trước /:id để không bị hiểu nhầm là id
router.get('/:id', c.getProperty);
router.post('/', requireRole('manager'), c.createProperty);
router.patch('/:id', requireRole('manager'), c.updateProperty);
router.delete('/:id', requireRole('manager'), c.deleteProperty);
router.patch('/:id/status', c.changeStatus);
router.post('/:id/images', uploadPropertyImages, c.uploadImages);
router.delete('/:id/images/:imageId', requireRole('manager'), c.removeImage);

module.exports = router;