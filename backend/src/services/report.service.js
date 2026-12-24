const Viewing = require('../models/Viewing');
const Opportunity = require('../models/Opportunity');
const Feedback = require('../models/Feedback');
const Property = require('../models/Property');
const User = require('../models/User');
const { VIEWING_STATUS, STAGES, LOST_REASONS, INTERESTS } = require('../utils/crmConstants');
const { STATUSES } = require('../utils/propertyConstants');

const DAY_MS = 24 * 60 * 60 * 1000;

const percent = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const sum = (rows) => rows.reduce((s, r) => s + r.count, 0);

// Đếm theo khóa cố định, khóa chưa có dữ liệu vẫn có giá trị 0
function countBy(rows, keys) {
  return Object.fromEntries(keys.map((key) => [key, rows.find((r) => r._id === key)?.count || 0]));
}

// from: đầu ngày bắt đầu. to: đầu ngày sau ngày kết thúc (không tính).
async function buildReport(from, to) {
  const inRange = { $gte: from, $lt: to };

  const [viewingRows, viewingAgentRows, dailyRows, stageRows, closedCount, lostRows, feedbackRows, propertyRows, agents] =
    await Promise.all([
      Viewing.aggregate([
        { $match: { deleted: false, scheduledAt: inRange } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Viewing.aggregate([
        { $match: { deleted: false, scheduledAt: inRange } },
        { $group: { _id: { agent: '$agent', status: '$status' }, count: { $sum: 1 } } },
      ]),
      Viewing.aggregate([
        { $match: { deleted: false, scheduledAt: inRange } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$scheduledAt', timezone: 'Asia/Ho_Chi_Minh' } },
            total: { $sum: 1 },
            done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Opportunity.aggregate([{ $match: { deleted: false } }, { $group: { _id: '$stage', count: { $sum: 1 } } }]),
      Opportunity.countDocuments({ deleted: false, stage: 'closed', closedAt: inRange }),
      Opportunity.aggregate([
        { $match: { deleted: false, stage: 'lost', closedAt: inRange } },
        { $group: { _id: '$lostReason', count: { $sum: 1 } } },
      ]),
      Feedback.aggregate([{ $match: { createdAt: inRange } }, { $group: { _id: '$interest', count: { $sum: 1 } } }]),
      Property.aggregate([{ $match: { deleted: false } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      User.find({ role: 'agent' }).select('name').lean(),
    ]);

  const viewingStatus = countBy(viewingRows, VIEWING_STATUS);
  const viewingTotal = sum(viewingRows);

  const byAgentMap = new Map(
    agents.map((a) => [String(a._id), { id: String(a._id), name: a.name, total: 0, done: 0, noShow: 0, cancelled: 0 }])
  );
  for (const row of viewingAgentRows) {
    const key = String(row._id.agent);
    if (!byAgentMap.has(key)) {
      byAgentMap.set(key, { id: key, name: 'Môi giới đã nghỉ', total: 0, done: 0, noShow: 0, cancelled: 0 });
    }
    const item = byAgentMap.get(key);
    item.total += row.count;
    if (row._id.status === 'done') item.done += row.count;
    if (row._id.status === 'no_show') item.noShow += row.count;
    if (row._id.status === 'cancelled') item.cancelled += row.count;
  }
  const byAgent = [...byAgentMap.values()]
    .map((a) => ({ ...a, doneRate: percent(a.done, a.total) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'vi'));

  const lostInRange = sum(lostRows);

  return {
    period: { from: from.toISOString(), to: new Date(to.getTime() - DAY_MS).toISOString() },
    viewings: {
      total: viewingTotal,
      byStatus: viewingStatus,
      doneRate: percent(viewingStatus.done, viewingTotal),
      byAgent,
    },
    daily: dailyRows.map((r) => ({ day: r._id, total: r.total, done: r.done })),
    opportunities: {
      byStage: countBy(stageRows, STAGES),
      closedInPeriod: closedCount,
      lostInPeriod: lostInRange,
      lostReasons: countBy(lostRows, LOST_REASONS),
      closeRate: percent(closedCount, closedCount + lostInRange),
    },
    feedback: {
      total: sum(feedbackRows),
      byInterest: countBy(feedbackRows, INTERESTS),
    },
    properties: {
      byStatus: countBy(propertyRows, STATUSES),
    },
  };
}

module.exports = { buildReport };