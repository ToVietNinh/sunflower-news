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

## CMS và dữ liệu

- `author` quản lý bản nháp của mình. `editor` và `admin` có quyền lên lịch và xuất bản. Chỉ `admin` quản lý tài khoản. Khi thêm thành viên, nhập mật khẩu riêng cho tài khoản đó.
- Người đọc có thể nhập bookmark lưu trong trình duyệt từ trang **Favorite Articles**. Bookmark của tài khoản đang đăng nhập được lưu trên máy chủ.
- Khi bật `AUTO_MIGRATE`, API áp dụng các file SQL theo thứ tự tên trong `backend/internal/database/migrations` và ghi phiên bản vào `schema_migrations`. Thêm file mới khi đổi schema. Viết migration có thể chạy lại sau lỗi vì MySQL tự commit các lệnh DDL.
- Có thể chạy kiểm thử MySQL bằng cách đặt `SUNFLOWER_TEST_DB_DSN` trỏ đến một database trống tên `sunflower_refactor_test` với các tùy chọn `parseTime=true&multiStatements=true`, rồi chạy `go test -race ./...` trong `backend/`.
