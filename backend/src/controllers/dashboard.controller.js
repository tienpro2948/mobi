const asyncHandler = require('../utils/asyncHandler');
const { summarize } = require('../services/dashboard.service');

const getDashboard = asyncHandler(async (req, res) => {
  const data = await summarize(req.user);
  res.json({ success: true, data });
});

module.exports = { getDashboard };