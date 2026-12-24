# Mặt bằng: hệ thống quản lý môi giới bất động sản bán

- Sinh viên: Nguyen Tran Nhat Tien
- Lớp: CDCNTT18B | MSSV: CDCNTT18B23
- Đề tài: 06, Property Sales (môi giới nhà đất)

## 1. Giới thiệu

Hệ thống giúp đội môi giới quản lý bất động sản, khách hàng, lịch xem nhà, cơ hội giao dịch và phản hồi sau buổi xem. Quản lý dùng website, môi giới dùng ứng dụng Android. Hai nền tảng dùng chung một REST API và một cơ sở dữ liệu MongoDB Atlas.

## 2. Chức năng chính

Website: đăng nhập, tổng quan và mặt bằng, bất động sản, khách hàng, lịch xem nhà theo tuần, pipeline giao dịch, nhật ký phản hồi, báo cáo có biểu đồ và xuất CSV, quản lý người dùng, trang tải APK.

Android: đăng nhập, tổng quan, khách hàng, lịch xem nhà, ghi phản hồi, nhật ký phản hồi, nhắc lịch trước 30 phút bằng thông báo cục bộ.

## 3. Kiến trúc

Website (React) và Android (Expo) gọi chung một REST API (Node.js, Express, mô hình MVC). API đọc và ghi vào MongoDB Atlas.

## 4. Địa chỉ đã triển khai

| Thành phần | Địa chỉ |
|---|---|
| Website | https://finalexam-h7ke.netlify.app |
| API (kiểm tra sức khỏe) | https://finalexam-08hm.onrender.com/api/health |
| Trang tải APK | https://finalexam-h7ke.netlify.app/tai-app |
| File APK | https://github.com/tienpro2948/FinalExam/releases/tag/v1.0.0 |
| Video demo | Không có |

Backend chạy gói miễn phí của Render nên sẽ ngủ khi không dùng. Lần truy cập đầu có thể mất khoảng 50 giây.

## 5. Tài khoản demo

| Vai trò | Email | Số điện thoại | Mật khẩu |
|---|---|---|---|
| Quản lý | quanly@gmail.com | 0900000001 | Quanly@2026 |
| Môi giới | moigioi@gmail.com | 0900000002 | Moigioi@2026 |

## 6. Cài đặt và chạy trên máy

Yêu cầu: Node.js 20 trở lên.

Backend (thư mục backend): tạo file .env với các biến PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN, APP_VERSION. Sau đó chạy lần lượt: npm install, npm run seed, node src/seed/seedCrm.js, npm run dev. API chạy ở cổng 5000.

Website (thư mục web): tạo file .env có dòng VITE_API_URL=http://localhost:5000/api. Sau đó chạy: npm install, npm run dev.

Android (thư mục mobile): tạo file .env có dòng EXPO_PUBLIC_API_URL=http://IP_MÁY:5000/api. Sau đó chạy: npm install, npx expo start -c. Quét mã QR bằng ứng dụng Expo Go khi điện thoại và máy tính cùng mạng Wi-Fi.

## 7. Kiểm thử

Postman: bộ kiểm thử nằm trong thư mục postman, gồm 88 request, chạy trên máy chủ thật. Lần chạy gần nhất: 86/88 request đạt, 2 request không đạt và 2 lỗi script. Hai request không đạt là "Môi giới khác đổi lịch không thuộc mình" và "Môi giới khác mở cơ hội không thuộc mình", do cấu hình token trong bộ test. Khi gọi API trực tiếp bằng token môi giới thử, cả hai đều trả 403 đúng yêu cầu.

Kiểm thử tích hợp theo kịch bản của đề bài được ghi trong mục 9 của DOC.md.

## 8. Ảnh chụp màn hình

Chưa có ảnh chụp.

## 9. Cấu trúc thư mục

- backend: API NodeJS, Express, MongoDB, theo mô hình MVC
- web: website React
- mobile: ứng dụng Android Expo
- postman: bộ kiểm thử Postman và môi trường
- docs/images: ảnh chụp màn hình
- DOC.md: phân tích, thiết kế, API contract, kết quả kiểm thử