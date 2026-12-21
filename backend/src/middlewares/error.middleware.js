const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(new ApiError(404, `Không tìm thấy đường dẫn: ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi máy chủ';
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Dữ liệu JSON gửi lên không hợp lệ';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Dữ liệu không hợp lệ';
    details = Object.fromEntries(Object.values(err.errors).map((e) => [e.path, e.message]));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Mã không đúng định dạng';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Dữ liệu đã tồn tại';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'Ảnh vượt quá 5MB';
  } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = 'Tải lên tối đa 8 ảnh mỗi lần';
  }

  // Lỗi máy chủ chỉ ghi ra terminal, không trả chi tiết cho client
  if (statusCode >= 500) {
    console.error(err);
    message = 'Lỗi máy chủ, vui lòng thử lại sau';
    details = undefined;
  }

  res.status(statusCode).json({ success: false, message, details });
}

module.exports = { notFound, errorHandler };