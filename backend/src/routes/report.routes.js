const express = require('express');
const { getSummary } = require('../controllers/report.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(requireAuth, requireRole('manager'));
router.get('/summary', getSummary);

module.exports = router;