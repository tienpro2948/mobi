const Opportunity = require('../models/Opportunity');
const Property = require('../models/Property');
const ApiError = require('../utils/ApiError');
const {
  STAGES,
  FINAL_STAGES,
  LOST_REASONS,
  STAGE_TO_PROPERTY_STATUS,
} = require('../utils/crmConstants');

async function setPropertyStatus(propertyId, status, byName) {
  const property = await Property.findById(propertyId);
  if (!property || property.status === status) return;
  property.statusHistory.push({ from: property.status, to: status, byName: `${byName} (giao dịch)` });
  property.status = status;
  await property.save();
}

// Tiếp nhận -> đang tư vấn -> đã xem -> đặt cọc -> chốt.
// Từ giai đoạn chưa kết thúc có thể chuyển sang mất cơ hội bất kỳ lúc nào.
async function changeStage(opp, { stage, lostReason = '' }, actor) {
  if (!STAGES.includes(stage)) {
    throw new ApiError(400, 'Giai đoạn không hợp lệ', { stage: 'Chọn giai đoạn trong danh sách' });
  }
  if (FINAL_STAGES.includes(opp.stage)) {
    throw new ApiError(409, 'Cơ hội đã kết thúc, không đổi được giai đoạn');
  }
  if (stage === opp.stage) {
    throw new ApiError(409, 'Cơ hội đang ở giai đoạn này');
  }
  if (stage === 'lost' && !LOST_REASONS.includes(lostReason)) {
    throw new ApiError(400, 'Chọn lý do mất cơ hội', { lostReason: 'Chọn lý do trong danh sách' });
  }
  if (stage === 'deposit' && !['consulting', 'viewed'].includes(opp.stage)) {
    throw new ApiError(409, 'Chỉ đặt cọc được sau khi đã tư vấn hoặc xem nhà');
  }
  if (stage === 'closed' && opp.stage !== 'deposit') {
    throw new ApiError(409, 'Chỉ chốt được cơ hội đang đặt cọc');
  }
  if (stage === 'deposit' || stage === 'closed') {
    const other = await Opportunity.exists({
      property: opp.property,
      stage,
      deleted: false,
      _id: { $ne: opp._id },
    });
    if (other) {
      throw new ApiError(
        409,
        stage === 'closed' ? 'Căn này đã có cơ hội chốt khác' : 'Căn này đang đặt cọc với khách khác'
      );
    }
  }

  const from = opp.stage;
  opp.stageHistory.push({ from, to: stage, byName: actor.name });
  opp.stage = stage;
  opp.lostReason = stage === 'lost' ? lostReason : '';
  if (FINAL_STAGES.includes(stage)) opp.closedAt = new Date();
  await opp.save();

  if (STAGE_TO_PROPERTY_STATUS[stage]) {
    await setPropertyStatus(opp.property, STAGE_TO_PROPERTY_STATUS[stage], actor.name);
  } else if (stage === 'lost' && from === 'deposit') {
    await setPropertyStatus(opp.property, 'reserved', actor.name);
  }
  return opp;
}

module.exports = { changeStage };