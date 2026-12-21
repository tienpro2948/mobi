const Viewing = require('../models/Viewing');
const ApiError = require('../utils/ApiError');
const { ACTIVE_VIEWING } = require('../utils/crmConstants');

// Kiểm tra lịch còn hiệu lực trùng khoảng [start, end) của môi giới hoặc của căn
async function assertNoConflict({ agentId, propertyId, start, end, excludeId }) {
  const overlap = {
    status: { $in: ACTIVE_VIEWING },
    scheduledAt: { $lt: end },
    endAt: { $gt: start },
  };
  if (excludeId) overlap._id = { $ne: excludeId };

  const [agentBusy, propertyBusy] = await Promise.all([
    Viewing.exists({ ...overlap, agent: agentId }),
    Viewing.exists({ ...overlap, property: propertyId }),
  ]);

  if (agentBusy) {
    throw new ApiError(409, 'Môi giới đã có lịch xem trùng khoảng giờ này', {
      scheduledAt: 'Chọn giờ khác',
    });
  }
  if (propertyBusy) {
    throw new ApiError(409, 'Căn này đã có lịch xem trùng khoảng giờ này', {
      scheduledAt: 'Chọn giờ khác',
    });
  }
}

module.exports = { assertNoConflict };