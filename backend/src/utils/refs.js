const OBJECT_ID = /^[a-f\d]{24}$/i;

function isObjectId(value) {
  return OBJECT_ID.test(String(value || ''));
}

// Id dạng chuỗi, lấy từ ObjectId hoặc từ document đã populate
function idOf(ref) {
  if (!ref) return '';
  if (typeof ref === 'string' || ref._bsontype === 'ObjectId') return String(ref);
  return String(ref._id);
}

// Thông tin rút gọn của một tham chiếu khi trả về cho client
function brief(ref, fields = []) {
  if (!ref) return null;
  if (typeof ref === 'string' || ref._bsontype === 'ObjectId') return { id: String(ref) };
  const out = { id: String(ref._id) };
  for (const field of fields) out[field] = ref[field];
  return out;
}

module.exports = { isObjectId, idOf, brief };