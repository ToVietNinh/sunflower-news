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
3. Đặt `GA_MEASUREMENT_ID` trong `.env` cạnh file Docker Compose, hoặc trong `wonderbuzz365/frontend/.env.local` nếu chạy Next.js trực tiếp. Với Compose production của WonderBuzz365, khi biến chưa được khai báo, mã mặc định là `G-7BVTYVMS2K`. Khai báo `GA_MEASUREMENT_ID=` để tắt Analytics. Frontend đọc mã lúc chạy. Sau khi triển khai phiên bản này, áp dụng thay đổi mã bằng `docker compose up -d --no-deps frontend` (production dùng `docker compose -f docker-compose.prod.yml up -d --no-deps frontend`), hoặc khởi động lại Next.js.
4. Mở trang chủ rồi bấm vào một bài viết. Trong **Báo cáo → Thời gian thực**, kiểm tra sự kiện `page_view` cho hai trang. URL gửi đi chỉ gồm tên miền và đường dẫn. Trang quản trị, đăng nhập, đăng ký, mật khẩu và bookmark được loại khỏi thống kê.

## Google AdSense

Mã AdSense nằm trong `<head>` của mọi trang công khai, và `/ads.txt` khai báo tài khoản được bán quảng cáo. Trang quản trị, tài khoản, đăng nhập, đăng ký, mật khẩu và bookmark không tải mã này. Production mặc định dùng `pub-3206678489397003`; đặt `ADSENSE_PUBLISHER_ID` trong `.env` để đổi, hoặc để trống để tắt, rồi khởi động lại frontend như với Analytics.

Nếu bật **Quảng cáo tự động** trong AdSense, thêm `/admin`, `/account`, `/bookmarks`, `/login`, `/register`, `/forgot-password` và `/reset-password` vào phần loại trừ trang.

## Hiệu suất và KPI của đội ngũ

Trang **Performance** trong CMS (`/admin/performance`) cho biết số bài đã xuất bản, lượt xem Google Analytics và tiến độ KPI của từng người theo tháng. Mọi thành viên tòa soạn xem được, `admin` và `author` đặt chỉ tiêu. Số bài lấy từ MySQL nên luôn có. Lượt xem cần kết nối GA4 Data API:

1. Trong [Google Cloud Console](https://console.cloud.google.com/), chọn hoặc tạo một project, rồi bật **Google Analytics Data API**.
2. Vào **IAM & Admin → Service Accounts**, tạo một service account (không cần cấp vai trò nào trong project), rồi tạo khóa dạng **JSON** và tải về.
3. Trong Google Analytics, mở **Quản trị → Quản lý quyền truy cập vào tài sản**, thêm email của service account với vai trò **Người xem**.
4. Trong **Quản trị → Chi tiết tài sản**, sao chép **Property ID** (chỉ gồm chữ số, khác mã `G-`) và xem múi giờ báo cáo.
5. Mã hóa khóa bằng `base64 -w0 key.json`, rồi điền vào `.env` cạnh file Docker Compose:

```dotenv
GA_PROPERTY_ID=123456789
GA_CREDENTIALS_BASE64=
ANALYTICS_TIMEZONE=Asia/Ho_Chi_Minh
```

6. Áp dụng bằng `docker compose up -d --no-deps backend` (production dùng `docker compose -f docker-compose.prod.yml up -d --no-deps backend`). Khóa JSON là thông tin bí mật: không commit, và xóa file tải về sau khi điền.

Cách tính:

- Lượt xem là `screenPageViews` của GA4 trong tháng, cộng trên mọi bài hiện thuộc về tác giả, kể cả bài cũ. Chỉ tính tên miền trong `SITE_URL`, có và không có `www`.
- Bài được ghép theo đường dẫn hiện tại. Nếu đổi slug, lượt xem của đường dẫn cũ không còn được cộng. Bài đã xóa cũng không được tính.
- Chỉ tiêu áp dụng từ tháng được chọn cho đến khi đặt chỉ tiêu mới ở tháng sau. Với tháng đang chạy, trạng thái so kết quả với tỷ lệ thời gian đã trôi qua.
- Kết quả GA4 được lưu tạm 15 phút. Google có thể cần một đến hai ngày để hoàn tất số liệu gần nhất.

## Phân quyền và nhật ký thay đổi

- `author` tự đăng, hẹn giờ, sửa và xóa bài của mình. Khi `author` đăng bài, máy chủ ghi giờ hiện tại. Bài đã đăng giữ nguyên ngày đăng, và `author` không chuyển về nháp được. Xóa bài đã đăng và đổi chỉ tiêu KPI được ghi vào Change history.
- **Team & Roles → Change history** ghi lại ai đã đổi vai trò, tài khoản, chỉ tiêu KPI, tác giả, ngày đăng, và ai đã gỡ hoặc xóa bài đã xuất bản. Nhật ký được lưu cùng lúc với thay đổi và không sửa được trong CMS.

## Google Search Console

Compose production đã có mã xác minh của WonderBuzz365 làm giá trị mặc định. Biến `GOOGLE_SITE_VERIFICATION` trong `.env` có thể ghi đè giá trị này; để biến trống để tắt thẻ xác minh. Website dùng `SITE_URL=https://wonderbuzz365.com` và cung cấp `/sitemap.xml`, `/sitemaps/1.xml` cùng `/robots.txt`. Sitemap lấy URL công khai trực tiếp từ MySQL, chia mỗi trang dữ liệu thành 5.000 URL. Các trang tài khoản và tìm kiếm được loại khỏi sitemap. Khi API lỗi, sitemap trả HTTP 503 để có thể thử lại.

1. Trong Search Console, thêm thuộc tính **Tiền tố URL** với địa chỉ `https://wonderbuzz365.com/` và chọn **Thẻ HTML**. Sao chép giá trị `content` của thẻ `google-site-verification` vào `GOOGLE_SITE_VERIFICATION` trong `.env`. Nếu chạy Next.js trực tiếp, đặt `SITE_URL` và `GOOGLE_SITE_VERIFICATION` trong `wonderbuzz365/frontend/.env.local`. [Xác minh quyền sở hữu theo hướng dẫn Google](https://support.google.com/webmasters/answer/9008080)
2. Triển khai cả backend và frontend có phần sitemap. Các biến được đọc lúc chạy. Khi đổi mã xác minh, áp dụng `.env` bằng `docker compose up -d --no-deps frontend` từ thư mục chứa `.env`, hoặc `docker compose -f docker-compose.prod.yml up -d --no-deps frontend` trên production.
3. Kiểm tra mã nguồn HTML trang chủ có thẻ xác minh trong `<head>`, rồi bấm **Xác minh** trong Search Console. Giữ nguyên mã xác minh sau khi hoàn tất.
4. Trong **Sơ đồ trang web**, gửi `sitemap.xml`. Mở file này trên tên miền công khai phải nhận được XML. [Gửi sitemap cho Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## CMS và dữ liệu

### Gửi email khôi phục qua Gmail / Google Workspace

1. Bật **Xác minh 2 bước** cho tài khoản gửi thư, rồi tạo mật khẩu ứng dụng mang tên `WonderBuzz365` tại [Mật khẩu ứng dụng Google](https://myaccount.google.com/apppasswords). Với Google Workspace, tính khả dụng phụ thuộc vào cài đặt tài khoản và quản trị viên. [Hướng dẫn của Google](https://support.google.com/accounts/answer/185833)
2. Điền cấu hình sau vào `.env` trên máy chạy Docker Compose. Thay địa chỉ email và URL website bằng thông tin thực tế. `SMTP_PASSWORD` dùng mật khẩu ứng dụng 16 ký tự, nhập liền các ký tự.

```dotenv
FRONTEND_URL=https://your-website.example
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_TLS_MODE=starttls
SMTP_USERNAME=your-account@gmail.com
SMTP_PASSWORD=
SMTP_FROM="WonderBuzz365 <your-account@gmail.com>"
```

Máy chủ Gmail hỗ trợ STARTTLS ở cổng 587. [Tài liệu SMTP Gmail](https://developers.google.com/workspace/gmail/imap/imap-smtp)

3. Áp dụng cấu hình bằng `docker compose up -d --no-deps backend`, hoặc `docker compose -f docker-compose.prod.yml up -d --no-deps backend` trên production, từ thư mục chứa `.env`.
4. Mở `/forgot-password`, yêu cầu gửi liên kết cho một tài khoản đã đăng ký, kiểm tra email và dùng liên kết để đặt lại mật khẩu. Nếu email chưa đến, kiểm tra thư rác và log backend. Liên kết hết hạn sau 30 phút.

### Quản lý tài khoản và dữ liệu

- **Đăng ký tài khoản** dùng cùng cấu hình SMTP và `FRONTEND_URL` với khôi phục mật khẩu. Người dùng nhập email tại `/register`, sau đó mở liên kết xác minh để đặt tên và mật khẩu. Liên kết dùng một lần và hết hạn sau 30 phút. Tài khoản hiện có vẫn đăng nhập như trước.
- Người dùng đã đăng nhập có thể đổi mật khẩu tại **Change Password** trong menu tài khoản hoặc CMS (`/account/password`). Cần nhập mật khẩu hiện tại; sau khi đổi thành công, tất cả phiên cũ bị vô hiệu hóa và người dùng đăng nhập lại bằng mật khẩu mới.
- **Forgot password?** trên trang đăng nhập và CMS dẫn đến `/forgot-password`. Email chứa liên kết dùng một lần, hết hạn sau 30 phút; đặt lại mật khẩu vô hiệu hóa các phiên đăng nhập cũ và các liên kết trước đó. API chỉ lưu bản băm token, không trả token cho trình duyệt yêu cầu gửi email và không tiết lộ email có tài khoản hay không.
- Để gửi email khôi phục, cấu hình `FRONTEND_URL` là URL công khai của website (HTTPS khi triển khai), `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USERNAME`, `SMTP_PASSWORD` và `SMTP_TLS_MODE` trong `.env`. Dùng `starttls` cho cổng 587 hoặc `tls` cho cổng 465 theo nhà cung cấp. Chế độ `none` chỉ dùng với bộ bắt email ở môi trường development. Thiếu cấu hình sẽ báo email tạm thời không khả dụng. SMTP gửi nền, giới hạn 8 kết nối đồng thời; lỗi gửi ghi vào log và hủy token tương ứng để có thể yêu cầu lại sau một phút. Có giới hạn theo IP và email; thời gian chờ gửi lại một phút cũng được kiểm tra trong MySQL qua các lần khởi động API.
- `author` có quyền như `admin`, trừ các việc sau: sửa hoặc xóa bài của người khác, đổi ngày hoặc gỡ bài đã đăng về nháp, đứng tên bài cho người khác, xóa category, sửa, đổi vai trò hoặc xóa thành viên. Khi thêm thành viên, `author` chỉ tạo được tài khoản `author` hoặc `reader`. `editor` quản lý mọi bài, category, quảng cáo, trang tĩnh và email đăng ký, nhưng chỉ xem Team & Roles và không đặt chỉ tiêu KPI. Chỉ `admin` đổi vai trò hoặc xóa tài khoản. Khi thêm thành viên, nhập mật khẩu riêng cho tài khoản đó.
- Người đọc có thể nhập bookmark lưu trong trình duyệt từ trang **Favorite Articles**. Bookmark của tài khoản đang đăng nhập được lưu trên máy chủ.
- Khi bật `AUTO_MIGRATE`, API áp dụng các file SQL theo thứ tự tên trong `wonderbuzz365/backend/internal/database/migrations` và ghi phiên bản vào `schema_migrations`. Thêm file mới khi đổi schema. Viết migration có thể chạy lại sau lỗi vì MySQL tự commit các lệnh DDL.
- Có thể chạy kiểm thử MySQL bằng cách đặt `SUNFLOWER_TEST_DB_DSN` trỏ đến một database trống tên `sunflower_refactor_test` với các tùy chọn `parseTime=true&multiStatements=true`, rồi chạy `go test -race ./...` trong `backend/`.
