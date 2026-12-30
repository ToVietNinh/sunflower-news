# Hướng dẫn truy cập & query Database Production (`http://postapp.ap.vn/`)

Trong [docker-compose.prod.yml](../docker-compose.prod.yml), container **MySQL 8.0** (`sunflower-mysql`) được bind về **`127.0.0.1:3307`** trên VPS (không mở công khai ra internet để bảo mật).

Bạn có thể truy cập và query dữ liệu an toàn, miễn phí 100% qua **SSH Tunnel** (dùng với DBeaver / TablePlus / MySQL Workbench / DataGrip) hoặc qua **MySQL CLI**.

---

## 1. Lấy thông tin kết nối trên VPS

SSH vào VPS và xem các biến `MYSQL_*` trong `/opt/sunflower-news/.env`:

```bash
ssh -i ~/.ssh/sunflower_deploy <VPS_USER>@<VPS_HOST> "grep '^MYSQL_' /opt/sunflower-news/.env"
```

Các giá trị cần dùng:
- **Database:** `MYSQL_DATABASE` (mặc định `sunflower_news`)
- **Username:** `MYSQL_USER` (mặc định `sunflower`)
- **Password:** `MYSQL_PASSWORD`
- **Port trên VPS loopback:** `MYSQL_HOST_PORT` (mặc định `3307`)

---

## 2. Cách 1 (Khuyên dùng): Kết nối bằng GUI (DBeaver / TablePlus / Workbench)

### Kiểu 1A — Cấu hình SSH Tunnel trực tiếp trong DBeaver / TablePlus (tiện nhất)

Không cần mở thêm cửa sổ terminal nào:

1. Tạo connection mới loại **MySQL** (hoặc **MySQL 8+**):
   - **Host:** `127.0.0.1`
   - **Port:** `3307`
   - **Database:** `sunflower_news`
   - **Username:** giá trị `MYSQL_USER` (mặc định `sunflower`)
   - **Password:** giá trị `MYSQL_PASSWORD`
2. Chuyển sang tab **SSH** và bật **Use SSH Tunnel**:
   - **Host/IP:** `<VPS_HOST>`
   - **Port:** `22` (hoặc `VPS_PORT` của bạn)
   - **User Name:** `<VPS_USER>`
   - **Authentication Method:** `Public Key`
   - **Private Key:** chọn file `~/.ssh/sunflower_deploy` (hoặc SSH key bạn đang dùng)
3. *(Nếu DBeaver báo lỗi `Public Key Retrieval is not allowed`)*: vào tab **Driver properties** → đặt `allowPublicKeyRetrieval = true` và `useSSL = false` (lưu lượng đã được mã hóa hoàn toàn bên trong SSH tunnel).
4. Bấm **Test Connection** → **Finish**.

### Kiểu 1B — Mở SSH Tunnel bằng `Makefile`

Chạy trên máy local (giữ cửa sổ terminal này mở trong lúc sử dụng):

```bash
make prod-db-tunnel VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>
```

*(Nếu dùng SSH key khác hoặc cổng SSH khác: thêm `SSH_KEY=~/.ssh/id_ed25519 VPS_PORT=22`.)*

Sau đó kết nối DBeaver / TablePlus / MySQL Workbench / `mysql` local tới:
- **Host:** `127.0.0.1`
- **Port:** `13307` *(cổng local mặc định, tránh trùng với MySQL local `3306`/`3307`)*
- **Database:** `sunflower_news`
- **User / Password:** lấy từ `/opt/sunflower-news/.env`

---

## 3. Cách 2: Query nhanh trực tiếp trên Terminal (SSH + MySQL CLI)

```bash
make prod-db-cli VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>
```

Lệnh sẽ SSH vào VPS, tự nạp biến từ `/opt/sunflower-news/.env` và mở thẳng phiên `mysql>` bên trong container `sunflower-mysql` mà không hiển thị mật khẩu ra lịch sử lệnh.

---

## 4. Backup Database trước khi sửa dữ liệu

Trước khi chạy `UPDATE` / `DELETE` trên production, nên backup nhanh về máy local (thư mục `backups/` đã được chặn trong `.gitignore`):

```bash
make prod-db-backup VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>
```

File nén sẽ được lưu tại `backups/sunflower_news_YYYYMMDD_HHMMSS.sql.gz` (dùng `--single-transaction` để không khóa bảng InnoDB khi đang chạy).

---

## 5. (Tùy chọn) Tạo tài khoản MySQL chỉ đọc (Read-Only)

Để tránh rủi ro xóa/sửa nhầm dữ liệu khi chỉ cần tra cứu, bạn có thể tạo riêng 1 user chỉ có quyền `SELECT`:

1. Mở MySQL bằng quyền `root` trên VPS:
   ```bash
   ssh -t -i ~/.ssh/sunflower_deploy <VPS_USER>@<VPS_HOST> \
     'set -a && . /opt/sunflower-news/.env && set +a && docker exec -it -e MYSQL_PWD="$MYSQL_ROOT_PASSWORD" sunflower-mysql mysql -u root "$MYSQL_DATABASE"'
   ```
2. Chạy SQL tạo user chỉ đọc (đổi mật khẩu mạnh):
   ```sql
   CREATE USER IF NOT EXISTS 'sunflower_ro'@'%' IDENTIFIED BY 'CHANGE_ME_STRONG_RO_PASSWORD';
   GRANT SELECT ON sunflower_news.* TO 'sunflower_ro'@'%';
   FLUSH PRIVILEGES;
   ```
3. Sau đó dùng `sunflower_ro` trong DBeaver / TablePlus cho mọi thao tác xem dữ liệu hàng ngày.

---

## 6. Danh sách bảng & câu query tra cứu nhanh

Schema gồm 10 bảng (định nghĩa tại [0001_init_schema.sql](../wonderbuzz365/backend/internal/database/migrations/0001_init_schema.sql)):

| Bảng | Mô tả |
| --- | --- |
| `users` | Tài khoản admin, editor, author, reader |
| `categories` | Chuyên mục bài viết |
| `posts` | Bài viết / video tin tức |
| `tags` | Thẻ bài viết |
| `post_tags` | Liên kết nhiều-nhiều giữa `posts` và `tags` |
| `bookmarks` | Bài viết đã lưu của người dùng |
| `newsletter_subscribers` | Danh sách đăng ký nhận bản tin |
| `static_pages` | Các trang tĩnh (`/p/[slug]`) |
| `contact_messages` | Tin nhắn gửi từ form liên hệ |
| `ad_slots` | Cấu hình vị trí quảng cáo |

### Một số câu SQL hay dùng

```sql
-- Xem toàn bộ bảng
SHOW TABLES;

-- Danh sách tài khoản và phân quyền
SELECT id, email, name, system_role, status, created_at
FROM users
ORDER BY id;

-- 10 bài viết mới nhất kèm chuyên mục và tác giả
SELECT p.id, p.title, p.status, c.name AS category, u.name AS author, p.view_count, p.published_at
FROM posts p
JOIN categories c ON c.id = p.category_id
JOIN users u ON u.id = p.author_id
ORDER BY p.published_at DESC
LIMIT 10;

-- Thống kê số bài viết theo trạng thái
SELECT status, COUNT(*) AS total FROM posts GROUP BY status;

-- Xem danh sách người đăng ký newsletter đang hoạt động
SELECT id, email, source, subscribed_at
FROM newsletter_subscribers
WHERE status = 'active'
ORDER BY subscribed_at DESC;

-- Xem tin nhắn liên hệ mới nhất
SELECT id, name, email, subject, created_at
FROM contact_messages
ORDER BY created_at DESC
LIMIT 20;
```
