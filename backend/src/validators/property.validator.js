const ApiError = require('../utils/ApiError');
const { PROPERTY_TYPES, STATUSES, DIRECTIONS } = require('../utils/propertyConstants');
const { isValidLot } = require('../utils/planLayout');

const has = (body, key) => Object.prototype.hasOwnProperty.call(body, key);
const text = (value) => (value === undefined || value === null ? '' : String(value).trim());
const num = (value) => (value === '' || value === undefined || value === null ? NaN : Number(value));

// Làm sạch dữ liệu. Khi sửa (partial), chỉ kiểm tra các trường được gửi lên
function validateProperty(body, { partial = false } = {}) {
  const errors = {};
  const out = {};
  const need = (key) => !partial || has(body, key);

  if (need('code')) {
    const code = text(body.code).toUpperCase();
    if (/^[A-Z0-9-]{2,20}$/.test(code)) out.code = code;
    else errors.code = 'Mã căn từ 2 đến 20 ký tự, gồm chữ, số hoặc dấu gạch ngang';
  }

  if (need('title')) {
    const title = text(body.title);
    if (title.length >= 3 && title.length <= 120) out.title = title;
    else errors.title = 'Tên cần từ 3 đến 120 ký tự';
  }

  if (need('type')) {
    if (PROPERTY_TYPES.includes(body.type)) out.type = body.type;
    else errors.type = 'Loại hình không hợp lệ';
  }

  if (need('district')) {
    const district = text(body.district);
    if (district) out.district = district;
    else errors.district = 'Nhập khu vực';
  }

  if (need('address')) {
    const address = text(body.address);
    if (address) out.address = address;
    else errors.address = 'Nhập địa chỉ';
  }

  if (need('area')) {
    const area = num(body.area);
    if (area > 0) out.area = area;
    else errors.area = 'Diện tích phải lớn hơn 0';
  }

  if (has(body, 'bedrooms')) {
    const beds = num(body.bedrooms);
    if (Number.isInteger(beds) && beds >= 0 && beds <= 20) out.bedrooms = beds;
    else errors.bedrooms = 'Số phòng ngủ từ 0 đến 20';
  }

  if (has(body, 'direction')) {
    const direction = text(body.direction);
    if (!direction || DIRECTIONS.includes(direction)) out.direction = direction;
    else errors.direction = 'Hướng không hợp lệ';
  }

  if (need('price')) {
    const price = num(body.price);
    if (price > 0) out.price = Math.round(price);
    else errors.price = 'Giá phải lớn hơn 0';
  }

  if (has(body, 'legalNote')) out.legalNote = text(body.legalNote).slice(0, 500);
  if (has(body, 'description')) out.description = text(body.description).slice(0, 3000);

  if (has(body, 'ridge')) {
    if (body.ridge === 'x' || body.ridge === 'y') out.ridge = body.ridge;
    else errors.ridge = 'Hướng nóc nhà không hợp lệ';
  }

  if (has(body, 'status')) {
    if (STATUSES.includes(body.status)) out.status = body.status;
    else errors.status = 'Trạng thái không hợp lệ';
  }

  if (has(body, 'agent')) out.agent = body.agent || null;

  if (has(body, 'lot')) {
    if (body.lot === null) {
      out.lot = null;
    } else {
      const col = num(body.lot && body.lot.col);
      const row = num(body.lot && body.lot.row);
      if (isValidLot(col, row)) out.lot = { col, row };
      else errors.lot = 'Vị trí lô không hợp lệ';
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Thông tin chưa hợp lệ', errors);
  }
  return out;
}

module.exports = { validateProperty };