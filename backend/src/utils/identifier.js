const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^0(3|5|7|8|9)\d{8}$/;

// Giữ đúng quy tắc với web (web/src/utils/validators.js)
function normalizePhone(raw) {
  let digits = String(raw).replace(/[\s.\-()]/g, '');
  if (digits.startsWith('+84')) {
    digits = `0${digits.slice(3)}`;
  } else if (digits.startsWith('84') && digits.length === 11) {
    digits = `0${digits.slice(2)}`;
  }
  return PHONE_RE.test(digits) ? digits : null;
}

// Trả về { type, value }, hoặc null nếu không hợp lệ
function parseIdentifier(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;

  if (value.includes('@')) {
    const email = value.toLowerCase();
    return EMAIL_RE.test(email) ? { type: 'email', value: email } : null;
  }

  const phone = normalizePhone(value);
  return phone ? { type: 'phone', value: phone } : null;
}

function checkPassword(password) {
  return {
    length: password.length >= 8,
    upper: /\p{Lu}/u.test(password),
    lower: /\p{Ll}/u.test(password),
    special: /[^\p{L}\p{N}\s]/u.test(password),
  };
}

module.exports = { parseIdentifier, checkPassword, normalizePhone };