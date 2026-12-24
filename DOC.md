# DOC.md: Mặt bằng, hệ thống quản lý môi giới nhà đất

Tài liệu ghi lại phân tích, thiết kế và kết quả kiểm thử của đề tài số 6 (Property Sales, môi giới nhà đất).

## 1. Mô tả bài toán

Đội môi giới nhà đất thường ghi thông tin khách, căn nhà và lịch xem ở nhiều nơi: bảng tính, nhóm chat, sổ tay. Hệ quả là bỏ sót khách, trùng lịch xem, mất phản hồi sau buổi xem, và quản lý không có số liệu để điều phối.

Hệ thống tập trung dữ liệu vào một backend dùng chung, với hai giao diện bổ trợ nhau: website cho quản lý và ứng dụng Android cho môi giới làm việc ngoài hiện trường.

- Đối tượng sử dụng: quản lý đội môi giới và môi giới nhà đất.
- Lợi ích: không bỏ sót khách, kiểm tra trùng lịch tự động, gợi ý căn theo nhu cầu khách, theo dõi tiến độ giao dịch và hiệu quả từng môi giới.

## 2. Vai trò người dùng

| Vai trò | Đăng nhập | Quyền chính | Giới hạn |
|---|---|---|---|
| Quản lý (manager) | Email hoặc số điện thoại | Xem toàn bộ dữ liệu; thêm, sửa, xóa căn; đặt vị trí trên mặt bằng; tạo môi giới, khóa, đặt lại mật khẩu; xem báo cáo; đánh dấu phản hồi đã đọc | Trên Android chỉ xem |
| Môi giới (agent) | Email hoặc số điện thoại | Thao tác khách, căn, lịch, cơ hội, phản hồi do mình phụ trách | Không xem dữ liệu của môi giới khác; không xem báo cáo toàn đội |
| Khách hàng, chủ nhà | Không đăng nhập | Thông tin được lưu và xử lý qua môi giới | Ngoài phạm vi đề tài |

## 3. Luồng hoạt động

Ví dụ một vòng đời giao dịch:

1. Quản lý thêm căn BDS-009 trên website. Backend kiểm tra mã căn và vị trí trên mặt bằng, rồi lưu vào MongoDB.
2. Môi giới mở ứng dụng Android, tải danh sách và thấy căn mới.
3. Môi giới tạo hồ sơ khách và đặt lịch xem. Backend kiểm tra trùng giờ của môi giới và của căn. Căn chuyển sang "Đã hẹn xem" ở lần xem đầu tiên.
4. Sau buổi xem, môi giới bấm "Đã xem" và ghi phản hồi trên Android.
5. Quản lý thấy phản hồi chưa đọc trên website, đánh dấu đã đọc, theo dõi cơ hội và xem báo cáo.

Nguồn dữ liệu là người dùng nhập trên website và Android. Mọi thao tác đi qua REST API. Kết quả trả về dạng JSON cho React (website) và React Native (Android).

## 4. Chức năng

| Nền tảng | Chức năng | Vị trí |
|---|---|---|
| Website | Đăng nhập, đăng ký | /login, /register |
| Website | Tổng quan: số liệu, lịch hôm nay, phễu giao dịch, mặt bằng | / |
| Website | Bất động sản: tìm, lọc, sắp xếp, thêm, sửa, xóa mềm, ảnh, đổi trạng thái, lịch sử | /properties |
| Website | Khách hàng: tìm, lọc, hồ sơ nhu cầu, gợi ý căn, tương tác, cơ hội | /customers |
| Website | Lịch xem nhà theo tuần: đặt lịch, xác nhận, đổi giờ, hủy có lý do, đã xem, khách vắng mặt | /viewings |
| Website | Pipeline giao dịch: chuyển giai đoạn, lý do mất cơ hội | /pipeline |
| Website | Nhật ký phản hồi: lọc, ghi phản hồi, đánh dấu đã đọc | /feedback |
| Website | Báo cáo theo kỳ, xuất CSV | /reports (quản lý) |
| Website | Quản lý người dùng: thêm môi giới, khóa, mở khóa, đặt lại mật khẩu | /users (quản lý) |
| Website | Tải ứng dụng Android: APK, mã QR, hướng dẫn cài | /android, /tai-app |
| Android | Đăng nhập, giữ phiên bằng SecureStore, đăng xuất | Màn hình đăng nhập |
| Android | Tổng quan: số liệu và lịch xem hôm nay | Tab Tổng quan |
| Android | Khách hàng: danh sách, tìm kiếm, chi tiết, thêm, sửa, xóa, tương tác | Tab Khách hàng |
| Android | Lịch xem: lọc sắp tới, đã xem, đã hủy; đặt lịch; xác nhận, hủy, đã xem; gọi khách | Tab Lịch xem |
| Android | Ghi phản hồi sau buổi xem; nhật ký phản hồi | Tab Lịch xem, tab Phản hồi |
| Android | Nhắc lịch trước 30 phút bằng thông báo cục bộ (tính năng thiết bị) | Tự động |

## 5. Thiết kế dữ liệu

Có 5 collection nghiệp vụ, không tính users.

| Collection | Trường chính | Ràng buộc |
|---|---|---|
| users | name, email (duy nhất, có thể trống), phone (duy nhất, có thể trống), passwordHash (không trả về client), role (manager, agent), active | Phải có email hoặc phone; mật khẩu băm bằng bcrypt |
| properties | code (duy nhất), title, type, district, address, area, bedrooms, direction, price (VND), status, agent, lot {col, row}, ridge, images[], statusHistory[], deleted | Mã căn duy nhất; một vị trí lô chỉ có một căn; xóa mềm |
| customers | name, phone, email, budgetMin, budgetMax, districts[], types[], bedrooms, note, agent, interactions[], lastContactAt, deleted | Không trùng số điện thoại khi chưa xóa |
| viewings | customer, property, agent, scheduledAt, durationMin, endAt, meetingPoint, status, cancelReason, deleted | Không trùng khoảng giờ cho cùng môi giới hoặc cùng căn |
| opportunities | customer, property, agent, stage, expectedPrice, lostReason, stageHistory[], closedAt, deleted | Một căn chỉ có một cơ hội chốt và một cơ hội đặt cọc tại một thời điểm |
| feedback | viewing (duy nhất), customer, property, agent, interest, offerPrice, comment, nextStep, isRead | Mỗi buổi xem tối đa một phản hồi; chỉ ghi sau khi buổi xem đã xem |

Quan hệ: một quản lý và nhiều môi giới. Mỗi môi giới phụ trách nhiều khách, căn, lịch và cơ hội. Một lịch xem có tối đa một phản hồi. Một căn có nhiều lịch và nhiều cơ hội theo thời gian.

Vòng đời trạng thái:

- Căn: đang bán (available) → đã hẹn xem (reserved) khi có lịch đầu tiên → đặt cọc (deposit) khi cơ hội vào giai đoạn đặt cọc → đã bán (sold) khi chốt. Quản lý có thể đổi tay; mọi thay đổi ghi vào lịch sử.
- Lịch xem: chờ xác nhận (pending) → đã xác nhận (confirmed) → đã xem (done) hoặc khách vắng mặt (no_show). Từ chờ xác nhận hoặc đã xác nhận có thể chuyển sang đã hủy (cancelled), bắt buộc có lý do.
- Cơ hội: tiếp nhận → đang tư vấn → đã xem → đặt cọc → chốt. Từ mọi giai đoạn chưa kết thúc có thể chuyển sang mất (lost), bắt buộc có lý do.

Chỉ mục: users.email và users.phone (duy nhất, sparse); properties.code (duy nhất); customers.phone; viewings (agent, scheduledAt) và (property, scheduledAt); opportunities (agent, stage); feedback.viewing (duy nhất).

## 6. API contract

Quy ước chung:

- Base URL: `https://<host>/api`. Request và response dạng JSON. ID là ObjectId dạng chuỗi. Ngày theo chuẩn ISO 8601.
- Thành công: `{ "success": true, "data": ... }`. Xóa thành công: `{ "success": true, "message": "..." }`.
- Lỗi: `{ "success": false, "message": "...", "details": { "tên_trường": "..." } }`.
- Xác thực: header `Authorization: Bearer <token>`. Token có hạn 8 giờ.
- Phạm vi: quản lý xem tất cả, môi giới chỉ xem dữ liệu của mình. Bản ghi tồn tại nhưng ngoài phạm vi trả 403; không tồn tại trả 404.

Mã trạng thái: 200 thành công; 201 tạo mới; 400 dữ liệu sai; 401 thiếu hoặc sai token; 403 không đủ quyền; 404 không tìm thấy; 409 trùng lặp hoặc chuyển trạng thái trái quy tắc; 429 đăng nhập quá nhiều lần; 500 lỗi máy chủ, thông báo chung.

| STT | Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|---|
| 1 | POST | /auth/login | Công khai | Đăng nhập bằng email hoặc số điện thoại |
| 2 | POST | /auth/register | Công khai | Tạo tài khoản môi giới |
| 3 | GET | /auth/me | Đăng nhập | Thông tin tài khoản hiện tại |
| 4 | GET | /users | Quản lý | Danh sách tài khoản |
| 5 | POST | /users | Quản lý | Tạo môi giới |
| 6 | GET | /users/agents | Quản lý | Danh sách môi giới đang dùng |
| 7 | PATCH | /users/me | Đăng nhập | Đổi tên hiển thị |
| 8 | PATCH | /users/:id | Quản lý | Khóa, mở khóa, đổi tên |
| 9 | POST | /users/:id/reset-password | Quản lý | Đặt lại mật khẩu |
| 10 | GET | /properties | Phạm vi | Danh sách, tìm kiếm, lọc, phân trang |
| 11 | GET | /properties/plan | Phạm vi | Dữ liệu mặt bằng |
| 12 | GET | /properties/:id | Phạm vi | Chi tiết căn |
| 13 | POST | /properties | Quản lý | Thêm căn |
| 14 | PATCH | /properties/:id | Quản lý | Sửa căn |
| 15 | DELETE | /properties/:id | Quản lý | Xóa mềm; 409 nếu còn lịch hoặc cơ hội mở |
| 16 | PATCH | /properties/:id/status | Phạm vi | Đổi trạng thái căn |
| 17 | POST | /properties/:id/images | Phạm vi | Tải ảnh minh họa |
| 18 | DELETE | /properties/:id/images/:imageId | Quản lý | Xóa ảnh |
| 19 | GET | /customers | Phạm vi | Danh sách, tìm kiếm, lọc |
| 20 | POST | /customers | Đăng nhập | Thêm khách; quản lý phải chọn môi giới |
| 21 | GET | /customers/:id | Phạm vi | Chi tiết khách |
| 22 | PATCH | /customers/:id | Phạm vi | Sửa hồ sơ khách |
| 23 | DELETE | /customers/:id | Phạm vi | Xóa mềm; 409 nếu còn cơ hội hoặc lịch mở |
| 24 | GET | /customers/:id/matches | Phạm vi | Gợi ý căn phù hợp |
| 25 | POST | /customers/:id/interactions | Phạm vi | Thêm tương tác |
| 26 | GET | /viewings | Phạm vi | Danh sách, lọc theo ngày và trạng thái |
| 27 | POST | /viewings | Đăng nhập | Đặt lịch; kiểm tra trùng giờ |
| 28 | GET | /viewings/:id | Phạm vi | Chi tiết lịch xem |
| 29 | PATCH | /viewings/:id | Phạm vi | Đổi giờ, chỉ khi chờ xác nhận hoặc đã xác nhận |
| 30 | PATCH | /viewings/:id/status | Phạm vi | Chuyển trạng thái lịch xem |
| 31 | GET | /opportunities | Phạm vi | Danh sách, lọc theo giai đoạn |
| 32 | POST | /opportunities | Đăng nhập | Tạo cơ hội giao dịch |
| 33 | GET | /opportunities/:id | Phạm vi | Chi tiết cơ hội |
| 34 | PATCH | /opportunities/:id/stage | Phạm vi | Chuyển giai đoạn |
| 35 | DELETE | /opportunities/:id | Phạm vi | Chỉ xóa khi còn ở giai đoạn tiếp nhận |
| 36 | GET | /feedback | Phạm vi | Danh sách, lọc theo mức quan tâm và trạng thái đọc |
| 37 | POST | /feedback | Đăng nhập | Ghi phản hồi; buổi xem phải đã xem |
| 38 | GET | /feedback/:id | Phạm vi | Chi tiết phản hồi |
| 39 | PATCH | /feedback/:id/read | Quản lý | Đánh dấu đã đọc |
| 40 | GET | /dashboard | Đăng nhập | Số liệu tổng quan theo phạm vi |
| 41 | GET | /reports/summary | Quản lý | Báo cáo theo kỳ, tối đa 366 ngày |
| 42 | GET | /app/android | Công khai | Thông tin bản APK để tải |

Bộ kiểm thử Postman đi kèm gồm nhiều request, bao phủ các endpoint trên và kiểm tra mã trạng thái tự động.

## 7. Wireframe và điều hướng

Website: thanh điều hướng bên trái. Trang danh sách có ô tìm kiếm và bộ lọc. Trang chi tiết gồm khối thông tin và lịch sử. Biểu mẫu mở trong hộp thoại. Lịch xem hiển thị theo tuần. Pipeline gồm các cột giai đoạn. Ảnh chụp màn hình đặt trong docs/images.

Android: màn hình đăng nhập, sau đó thanh tab năm mục:

- Tổng quan.
- Khách hàng: danh sách → chi tiết → thêm hoặc sửa.
- Lịch xem: danh sách → chi tiết → đặt lịch, hoặc ghi phản hồi.
- Phản hồi.
- Cá nhân: thông tin tài khoản và đăng xuất.

Điều hướng truyền ID (customerId, viewingId), không truyền bản ghi cũ.

## 8. Kiến trúc

Website (React) và Android (Expo) đều gọi chung một REST API (Node.js, Express, theo mô hình MVC). API đọc và ghi vào cùng một cơ sở dữ liệu MongoDB Atlas.

Tổ chức backend:

- config: kết nối MongoDB và biến môi trường.
- models: schema của từng collection.
- routes: đường dẫn và middleware xác thực, phân quyền.
- controllers: nhận yêu cầu, gọi service, trả kết quả.
- services: quy tắc nghiệp vụ (phạm vi truy cập, trùng lịch, giai đoạn cơ hội, gợi ý, báo cáo).
- validators: kiểm tra dữ liệu đầu vào.
- middlewares: xác thực, phân quyền, tải ảnh, xử lý lỗi.

Ví dụ luồng xử lý, thao tác thêm tương tác khách trên Android:

1. Màn hình chi tiết khách gọi customerApi.addInteraction.
2. Axios đính token lấy từ SecureStore.
3. Route /customers/:id/interactions kiểm tra token (requireAuth).
4. Controller tải khách bằng loadForUser. Nếu khách không thuộc phạm vi, trả 403.
5. Validator kiểm tra loại tương tác và nội dung.
6. Model ghi vào MongoDB.
7. API trả JSON 201. Màn hình tải lại chi tiết và hiện dòng mới.

Bảo mật: mật khẩu băm bcrypt; JWT ký bằng JWT_SECRET; helmet thêm header bảo mật; giới hạn 50 lần đăng nhập hoặc đăng ký trong 15 phút; phân quyền kiểm tra ở máy chủ, không tin role hay agent do client gửi; lỗi 500 không trả chi tiết; CORS chỉ cho phép origin đã khai báo; Android lưu token trong SecureStore; file .env không đưa lên Git.

## 9. Kế hoạch thực hiện và kiểm thử

| Giai đoạn | Nội dung | Kết quả |
|---|---|---|
| Phân tích | Mô tả bài toán, vai trò, luồng, thiết kế dữ liệu, API contract | Mục 1 đến 6 của tài liệu |
| Backend | MVC, MongoDB, xác thực, phân quyền, CRUD, tìm kiếm, lọc, dữ liệu mẫu | 42 endpoint |
| Website | Trang quản lý, dashboard, responsive, trang tải APK | Trên 10 trang chức năng |
| Android | Điều hướng, component, state, hook, services API, SecureStore, thông báo | 11 màn hình |
| Tích hợp | Hai nền tảng dùng chung backend, kiểm thử theo kịch bản | Bảng kiểm thử bên dưới |
| Nghiệm thu | Triển khai HTTPS, build APK, cập nhật tài liệu | README.md, DOC.md, Postman, APK |

Kiểm thử tích hợp (kịch bản của đề bài, mục 4):

| STT | Kịch bản | Cách thực hiện | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|---|
| 1 | Đăng nhập trên web và Android | Đăng nhập cùng tài khoản môi giới trên hai nền tảng | Cùng dữ liệu, đúng quyền |  |
| 2 | Thêm dữ liệu trên web | Quản lý thêm căn trên web, môi giới tải lại danh sách trên Android | Android thấy căn mới |  |
| 3 | Sửa hoặc xóa trên Android | Môi giới sửa hồ sơ khách hoặc xóa khách trên Android, tải lại web | Web phản ánh thay đổi |  |
| 4 | Thiếu dữ liệu hoặc sai ID | Postman: tạo khách thiếu tên, mở ID sai định dạng, ID không tồn tại | 400, 400, 404 kèm thông báo |  |
| 5 | Truy cập dữ liệu người khác | Môi giới khác mở khách, lịch và cơ hội của môi giới khác | 403, dữ liệu không đổi |  |
| 6 | Mất mạng trên Android | Tắt mạng, mở tab Lịch xem, thử lưu một khách | Báo lỗi, app không thoát |  |

Kiểm thử bổ sung: token sai hoặc thiếu (401), trùng số điện thoại (409), trùng giờ xem (409), chốt khi chưa đặt cọc (409), ghi phản hồi khi buổi xem chưa xong (409), khóa tài khoản rồi đăng nhập (403), báo cáo quá 366 ngày (400).

Kết quả Postman (Collection Runner, máy chủ thật): 86/88 request đạt, 2 request không đạt và 2 lỗi script. Hai request không đạt là đổi lịch và mở cơ hội của môi giới khác, do cấu hình token trong bộ test. Gọi API trực tiếp bằng token môi giới thử cho kết quả 403 đúng yêu cầu.

Nhật ký điều chỉnh thiết kế:

| Thay đổi | Lý do |
|---|---|
| Truy cập bản ghi của người khác trả 403 thay vì 404 | Khớp kịch bản 5 của đề bài; phân biệt với bản ghi không tồn tại |
| Thêm quy tắc trùng giờ cho cả môi giới và căn | Đề tài yêu cầu cảnh báo khi môi giới bị đặt trùng giờ |
| Thêm API GET /app/android | Website cần trang tải APK |
| Giới hạn số lần đăng nhập và đăng ký | Yêu cầu bảo mật, chống dò mật khẩu |
| Chỉ xóa cơ hội ở giai đoạn tiếp nhận | Không xóa dữ liệu đã có tiến trình giao dịch |
