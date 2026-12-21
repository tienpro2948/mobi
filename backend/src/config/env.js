const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  apkUrl: process.env.APK_URL || '',
  appVersion: process.env.APP_VERSION || '1.0.0',
};

if (!env.mongoUri) throw new Error('Thiếu MONGODB_URI (đặt trong .env hoặc biến môi trường)');
if (!env.jwtSecret) throw new Error('Thiếu JWT_SECRET (đặt trong .env hoặc biến môi trường)');

module.exports = env;