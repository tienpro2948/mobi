export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

// Chấp nhận 0901234567, 0901 234 567, 090-123-4567, +84 901 234 567 và 84901234567
export function normalizePhone(raw) {
  let digits = raw.replace(/[\s.\-()]/g, '');
  if (digits.startsWith('+84')) {
    digits = `0${digits.slice(3)}`;
  } else if (digits.startsWith('84') && digits.length === 11) {
    digits = `0${digits.slice(2)}`;
  }
  return /^0(3|5|7|8|9)\d{8}$/.test(digits) ? digits : null;
}

export function parseIdentifier(raw) {
  const value = raw.trim();

  if (!value) {
    return { valid: false, type: null, value: '', message: 'Nhập email hoặc số điện thoại' };
  }

  if (value.includes('@')) {
    if (isEmail(value)) {
      return {
        valid: true,
        type: 'email',
        value: value.toLowerCase(),
        message: 'Bạn sẽ đăng nhập bằng email này',
      };
    }
    return { valid: false, type: 'email', value, message: 'Email chưa đúng, ví dụ ten@gmail.com' };
  }

  const phone = normalizePhone(value);
  if (phone) {
    return {
      valid: true,
      type: 'phone',
      value: phone,
      message: 'Bạn sẽ đăng nhập bằng số điện thoại này',
    };
  }

  return {
    valid: false,
    type: 'phone',
    value,
    message: 'Số điện thoại cần đủ 10 số, ví dụ 0901 234 567',
  };
}

export const PASSWORD_RULES = [
  { id: 'length', label: 'Ít nhất 8 ký tự', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'Có chữ in hoa', test: (p) => /\p{Lu}/u.test(p) },
  { id: 'lower', label: 'Có chữ thường', test: (p) => /\p{Ll}/u.test(p) },
  { id: 'special', label: 'Có ký tự đặc biệt như @ # !', test: (p) => /[^\p{L}\p{N}\s]/u.test(p) },
];

export function checkPassword(password) {
  return PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    ok: rule.test(password),
  }));
}