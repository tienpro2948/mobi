const express = require('express');
const c = require('../controllers/opportunity.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', c.listOpportunities);
router.post('/', c.createOpportunity);
router.get('/:id', c.getOpportunity);
router.patch('/:id/stage', c.updateStage);
router.delete('/:id', c.deleteOpportunity);

module.exports = router;