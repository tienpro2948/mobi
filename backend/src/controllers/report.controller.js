const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { buildReport } = require('../services/report.service');

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 366;

// Nhận from và to dạng YYYY-MM-DD, mặc định là 30 ngày gần nhất
function parseRange(query) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const to = query.to ? new Date(`${query.to}T00:00:00`) : today;
  const from = query.from ? new Date(`${query.from}T00:00:00`) : new Date(to.getTime() - 29 * DAY_MS);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    throw new ApiError(400, 'Ngày không đúng định dạng YYYY-MM-DD');
  }
  if (from > to) throw new ApiError(400, 'Ngày bắt đầu phải trước ngày kết thúc');
  if ((to - from) / DAY_MS > MAX_DAYS) throw new ApiError(400, 'Khoảng thời gian tối đa 366 ngày');

  return { from, to: new Date(to.getTime() + DAY_MS) };
}

const getSummary = asyncHandler(async (req, res) => {
  const { from, to } = parseRange(req.query);
  const data = await buildReport(from, to);
  res.json({ success: true, data });
});

module.exports = { getSummary };