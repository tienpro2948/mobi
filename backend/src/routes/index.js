const express = require('express');
const authRoutes = require('./auth.routes');
const propertyRoutes = require('./property.routes');
const userRoutes = require('./user.routes');
const customerRoutes = require('./customer.routes');
const viewingRoutes = require('./viewing.routes');
const opportunityRoutes = require('./opportunity.routes');
const feedbackRoutes = require('./feedback.routes');
const dashboardRoutes = require('./dashboard.routes');
const reportRoutes = require('./report.routes');
const appRoutes = require('./app.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/properties', propertyRoutes);
router.use('/users', userRoutes);
router.use('/customers', customerRoutes);
router.use('/viewings', viewingRoutes);
router.use('/opportunities', opportunityRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/app', appRoutes);

module.exports = router;