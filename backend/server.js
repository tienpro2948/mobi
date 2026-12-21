const app = require('./src/app');
const env = require('./src/config/env');
const connectDB = require('./src/config/db');

process.on('unhandledRejection', (err) => {
  console.error('Lỗi chưa được xử lý:', err);
});

const server = app.listen(env.port, () => {
  console.log(`Backend chạy tại http://localhost:${env.port}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Cổng ${env.port} đang bị chiếm. Tắt backend cũ hoặc tiến trình đang dùng cổng này rồi chạy lại.`);
  } else {
    console.error('Không mở được server:', err.message);
  }
  process.exit(1);
});

connectDB();