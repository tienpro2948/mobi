const mongoose = require('mongoose');
const env = require('./env');

const RETRY_MS = 5000;

async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log(`MongoDB đã kết nối: ${mongoose.connection.name}`);
  } catch (err) {
    console.error(`Chưa kết nối được MongoDB tại ${env.mongoUri}`);
    console.error(`Lý do: ${err.message}`);
    console.error(`Sẽ thử lại sau ${RETRY_MS / 1000} giây. Hãy kiểm tra MongoDB đã chạy chưa.`);
    setTimeout(connectDB, RETRY_MS);
  }
}

module.exports = connectDB;