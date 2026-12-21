const express = require('express');
const c = require('../controllers/feedback.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', c.listFeedback);
router.post('/', c.createFeedback);
router.get('/:id', c.getFeedback);
router.patch('/:id/read', requireRole('manager'), c.markRead);

module.exports = router;