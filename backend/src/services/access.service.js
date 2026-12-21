const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const { isObjectId, idOf } = require('../utils/refs');

// Quản lý xem tất cả, môi giới chỉ xem dữ liệu do mình phụ trách
function scopeFor(user) {
  return user.role === 'manager' ? {} : { agent: user._id };
}

// Quyết định truy cập nằm ở máy chủ, không tin dữ liệu client gửi lên
function assertCanAccess(doc, user) {
  if (user.role === 'manager') return doc;
  if (idOf(doc.agent) !== String(user._id)) {
    throw new ApiError(403, 'Bạn không có quyền truy cập dữ liệu này');
  }
  return doc;
}

// 400 nếu id sai định dạng, 404 nếu không tồn tại, 403 nếu tồn tại nhưng không thuộc phạm vi
async function loadForUser(Model, id, user) {
  if (!isObjectId(id)) throw new ApiError(400, 'Mã không đúng định dạng');
  const doc = await Model.findById(id);
  if (!doc || doc.deleted) throw new ApiError(404, 'Không tìm thấy dữ liệu');
  return assertCanAccess(doc, user);
}

async function resolveActiveAgent(agentId) {
  const invalid = () =>
    new ApiError(400, 'Môi giới không hợp lệ', { agent: 'Chọn môi giới đang hoạt động' });
  if (!isObjectId(agentId)) throw invalid();
  const agent = await User.findOne({ _id: agentId, role: 'agent', active: true });
  if (!agent) throw invalid();
  return agent;
}

// Người phụ trách bản ghi mới: môi giới là chính mình, quản lý phải chọn môi giới
async function ownerFor(user, requestedAgent) {
  if (user.role !== 'manager') return user._id;
  if (!requestedAgent) {
    throw new ApiError(400, 'Chọn môi giới phụ trách', { agent: 'Chọn môi giới phụ trách' });
  }
  const agent = await resolveActiveAgent(requestedAgent);
  return agent._id;
}

module.exports = { scopeFor, assertCanAccess, loadForUser, resolveActiveAgent, ownerFor };