docker exec -it mysql-container mysql -u root -p

Bắt đầu query ngay
  
  • Xem hướng dẫn chi tiết (DBeaver/TablePlus, SSH Tunnel, tạo user read-only, 10 bảng & SQL mẫu): docs/DB_ACCESS.md
  • Mở SSH Tunnel cho DBeaver / TablePlus (kết nối vào 127.0.0.1:13307):
    make prod-db-tunnel VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>
  
  • Mở MySQL CLI trực tiếp qua SSH:
    make prod-db-cli VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>
  
  • Backup DB về máy local trước khi chỉnh sửa:
    make prod-db-backup VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>


trigger CI/CD

## Google Analytics 4

1. Trong Google Analytics, mở **Quản trị → Luồng dữ liệu → Web**, chọn luồng của WonderBuzz365 và sao chép **Measurement ID** bắt đầu bằng `G-`.
2. Tắt **Enhanced measurement** cho luồng này. Website tự gửi một sự kiện `page_view` khi mở trang công khai hoặc chuyển sang đường dẫn công khai khác. Tắt đo lường tự động để tránh đếm hai lần và thu thập URL hoặc dữ liệu biểu mẫu ngoài phạm vi này. [Hướng dẫn đo lượt xem của Google](https://developers.google.com/analytics/devguides/collection/ga4/views)
3. Đặt `GA_MEASUREMENT_ID` trong `.env` cạnh file Docker Compose, hoặc trong `frontend/.env.local` nếu chạy Next.js trực tiếp. Với Compose production của WonderBuzz365, khi biến chưa được khai báo, mã mặc định là `G-7BVTYVMS2K`. Khai báo `GA_MEASUREMENT_ID=` để tắt Analytics. Frontend đọc mã lúc chạy. Sau khi triển khai phiên bản này, áp dụng thay đổi mã bằng `docker compose up -d --no-deps frontend` (production dùng `docker compose -f docker-compose.prod.yml up -d --no-deps frontend`), hoặc khởi động lại Next.js.
4. Mở trang chủ rồi bấm vào một bài viết. Trong **Báo cáo → Thời gian thực**, kiểm tra sự kiện `page_view` cho hai trang. URL gửi đi chỉ gồm tên miền và đường dẫn. Trang quản trị, đăng nhập, đăng ký, mật khẩu và bookmark được loại khỏi thống kê.

## CMS và dữ liệu

- Người dùng đã đăng nhập có thể đổi mật khẩu tại **Change Password** trong menu tài khoản hoặc CMS (`/account/password`). Cần nhập mật khẩu hiện tại; sau khi đổi thành công, tất cả phiên cũ bị vô hiệu hóa và người dùng đăng nhập lại bằng mật khẩu mới.
- **Forgot password?** trên trang đăng nhập và CMS dẫn đến `/forgot-password`. Email chứa liên kết dùng một lần, hết hạn sau 30 phút; đặt lại mật khẩu vô hiệu hóa các phiên đăng nhập cũ và các liên kết trước đó. API chỉ lưu bản băm token, không trả token cho trình duyệt yêu cầu gửi email và không tiết lộ email có tài khoản hay không.
- Để gửi email khôi phục, cấu hình `FRONTEND_URL` là URL công khai của website (HTTPS khi triển khai), `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USERNAME`, `SMTP_PASSWORD` và `SMTP_TLS_MODE` trong `.env`. Dùng `starttls` cho cổng 587 hoặc `tls` cho cổng 465 theo nhà cung cấp. Chế độ `none` chỉ dùng với bộ bắt email ở môi trường development. Thiếu cấu hình sẽ báo email tạm thời không khả dụng. SMTP gửi nền, giới hạn 8 kết nối đồng thời; lỗi gửi ghi vào log và hủy token tương ứng để có thể yêu cầu lại sau một phút. Có giới hạn theo IP và email; thời gian chờ gửi lại một phút cũng được kiểm tra trong MySQL qua các lần khởi động API.
- `author` quản lý bản nháp của mình. `editor` và `admin` có quyền lên lịch và xuất bản. Chỉ `admin` quản lý tài khoản. Khi thêm thành viên, nhập mật khẩu riêng cho tài khoản đó.
- Người đọc có thể nhập bookmark lưu trong trình duyệt từ trang **Favorite Articles**. Bookmark của tài khoản đang đăng nhập được lưu trên máy chủ.
- Khi bật `AUTO_MIGRATE`, API áp dụng các file SQL theo thứ tự tên trong `backend/internal/database/migrations` và ghi phiên bản vào `schema_migrations`. Thêm file mới khi đổi schema. Viết migration có thể chạy lại sau lỗi vì MySQL tự commit các lệnh DDL.
- Có thể chạy kiểm thử MySQL bằng cách đặt `SUNFLOWER_TEST_DB_DSN` trỏ đến một database trống tên `sunflower_refactor_test` với các tùy chọn `parseTime=true&multiStatements=true`, rồi chạy `go test -race ./...` trong `backend/`.
