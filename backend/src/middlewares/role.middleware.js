const ApiError = require('../utils/ApiError');

// Dùng sau requireAuth: requireRole('manager')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Bạn không có quyền thực hiện thao tác này'));
    }
    next();
  };
}

module.exports = { requireRole };