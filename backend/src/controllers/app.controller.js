const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');

const FILE_NAME = 'mat-bang.apk';
const LOCAL_APK = path.join(__dirname, '..', '..', 'public', 'downloads', FILE_NAME);

// Ưu tiên APK_URL (ví dụ liên kết GitHub Release). Nếu chưa đặt thì dùng file trong public/downloads.
const getAndroidInfo = asyncHandler(async (req, res) => {
  const hasLocal = fs.existsSync(LOCAL_APK);
  const sizeBytes = hasLocal ? fs.statSync(LOCAL_APK).size : null;

  let url = env.apkUrl;
  if (!url && hasLocal) {
    url = `${req.protocol}://${req.get('host')}/downloads/${FILE_NAME}`;
  }

  res.json({
    success: true,
    data: {
      available: Boolean(url),
      version: env.appVersion,
      fileName: FILE_NAME,
      sizeBytes,
      url: url || null,
    },
  });
});

module.exports = { getAndroidInfo };