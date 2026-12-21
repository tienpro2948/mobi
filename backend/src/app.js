const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();

// Khi chạy trên hosting sau proxy HTTPS, tin một lớp proxy để đọc đúng IP
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

// Cho phép web ở cổng khác tải ảnh từ /uploads
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const DEV_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === env.corsOrigin || DEV_ORIGIN.test(origin)) {
        return callback(null, true);
      }
      callback(null, false);
    },
    credentials: true,
  })
);

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const time = new Date().toLocaleTimeString('vi-VN');
    console.log(`[${time}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use('/downloads', express.static(path.join(__dirname, '..', 'public', 'downloads')));

app.get('/api/health', (req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'đã kết nối' : 'chưa kết nối';
  res.json({ success: true, message: 'Backend đang hoạt động', database });
});

app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  res.status(503).json({
    success: false,
    message: 'Chưa kết nối được cơ sở dữ liệu MongoDB. Kiểm tra MongoDB đã chạy chưa.',
  });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;