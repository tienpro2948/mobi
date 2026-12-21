const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { login, register, me } = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

// Giới hạn số lần đăng nhập và đăng ký để chống dò mật khẩu
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Bạn thao tác quá nhiều lần, thử lại sau 15 phút' },
});

router.post('/login', authLimiter, login);
router.post('/register', authLimiter, register);
router.get('/me', requireAuth, me);

module.exports = router;