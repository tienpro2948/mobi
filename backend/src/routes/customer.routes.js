const express = require('express');
const c = require('../controllers/customer.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', c.listCustomers);
router.post('/', c.createCustomer);
router.get('/:id', c.getCustomer);
router.patch('/:id', c.updateCustomer);
router.delete('/:id', c.deleteCustomer);
router.get('/:id/matches', c.matchesForCustomer);
router.post('/:id/interactions', c.addInteraction);

module.exports = router;