const Property = require('../models/Property');
const Viewing = require('../models/Viewing');
const Opportunity = require('../models/Opportunity');
const Customer = require('../models/Customer');
const Feedback = require('../models/Feedback');
const { scopeFor } = require('./access.service');
const { brief } = require('../utils/refs');
const { STATUSES } = require('../utils/propertyConstants');
const { ACTIVE_VIEWING, STAGES } = require('../utils/crmConstants');

const DAY_MS = 24 * 60 * 60 * 1000;

function countsByKey(rows, keys) {
  return Object.fromEntries(keys.map((key) => [key, rows.find((r) => r._id === key)?.count || 0]));
}

async function summarize(user) {
  const scope = scopeFor(user);
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart.getTime() + DAY_MS);
  const weekEnd = new Date(now.getTime() + 7 * DAY_MS);
  const viewingToday = { ...scope, status: { $in: ACTIVE_VIEWING }, scheduledAt: { $gte: todayStart, $lt: todayEnd } };

  const [propertyRows, stageRows, customers, viewingsToday, viewingsWeek, todayList, unreadFeedback] =
    await Promise.all([
      Property.aggregate([{ $match: { deleted: false, ...scope } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Opportunity.aggregate([{ $match: { deleted: false, ...scope } }, { $group: { _id: '$stage', count: { $sum: 1 } } }]),
      Customer.countDocuments({ deleted: false, ...scope }),
      Viewing.countDocuments(viewingToday),
      Viewing.countDocuments({ ...scope, status: { $in: ACTIVE_VIEWING }, scheduledAt: { $gte: now, $lt: weekEnd } }),
      Viewing.find(viewingToday)
        .sort({ scheduledAt: 1 })
        .limit(10)
        .populate('customer', 'name phone')
        .populate('property', 'code title'),
      user.role === 'manager' ? Feedback.countDocuments({ isRead: false }) : null,
    ]);

  return {
    properties: countsByKey(propertyRows, STATUSES),
    opportunities: countsByKey(stageRows, STAGES),
    customers,
    viewingsToday,
    viewingsNext7Days: viewingsWeek,
    unreadFeedback,
    todayViewings: todayList.map((v) => ({
      id: String(v._id),
      scheduledAt: v.scheduledAt,
      status: v.status,
      customer: brief(v.customer, ['name', 'phone']),
      property: brief(v.property, ['code', 'title']),
    })),
  };
}

module.exports = { summarize };