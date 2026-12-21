const express = require('express');
const c = require('../controllers/user.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', requireRole('manager'), c.listUsers);
router.post('/', requireRole('manager'), c.createAgent);
router.get('/agents', requireRole('manager'), c.listAgents);
router.patch('/me', c.updateMe);
router.patch('/:id', requireRole('manager'), c.updateUser);
router.post('/:id/reset-password', requireRole('manager'), c.resetPassword);

module.exports = router;