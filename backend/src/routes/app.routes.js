const express = require('express');
const { getAndroidInfo } = require('../controllers/app.controller');

const router = express.Router();

// Công khai: trang tải APK dùng được trước khi đăng nhập
router.get('/android', getAndroidInfo);

module.exports = router;