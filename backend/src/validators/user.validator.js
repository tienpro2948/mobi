const ApiError = require('../utils/ApiError');
const { parseIdentifier, checkPassword } = require('../utils/identifier');

const text = (value) => (value === undefined || value === null ? '' : String(value).trim());

const passwordOk = (password) => Object.values(checkPassword(password)).every(Boolean);

function validateNewAgent(body = {}) {
  const errors = {};

  const id = parseIdentifier(body.identifier);
  if (!id) errors.identifier = 'Email hoặc số điện thoại chưa đúng';

  const name = text(body.name);
  if (name.length < 2 || name.length > 60) errors.name = 'Tên cần từ 2 đến 60 ký tự';

  const password = String(body.password || '');
  if (!passwordOk(password)) {
    errors.password = 'Mật khẩu cần ít nhất 8 ký tự, có chữ in hoa, chữ thường và ký tự đặc biệt';
  }

  if (Object.keys(errors).length > 0) throw new ApiError(400, 'Thông tin chưa hợp lệ', errors);
  return { id, name, password };
}

function validatePassword(body = {}) {
  const password = String(body.password || '');
  if (!passwordOk(password)) {
    throw new ApiError(400, 'Thông tin chưa hợp lệ', {
      password: 'Mật khẩu cần ít nhất 8 ký tự, có chữ in hoa, chữ thường và ký tự đặc biệt',
    });
  }
  return password;
}

module.exports = { validateNewAgent, validatePassword };