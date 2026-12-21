const express = require('express');
const c = require('../controllers/viewing.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', c.listViewings);
router.post('/', c.createViewing);
router.get('/:id', c.getViewing);
router.patch('/:id', c.updateViewing);
router.patch('/:id/status', c.changeViewingStatus);

module.exports = router;