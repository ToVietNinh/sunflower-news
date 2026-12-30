# SEO và Google Discover — 20/12/2026

## Thay đổi

- Root metadata cho phép `max-image-preview:large`.
- Các trang công khai và trang tài khoản/tìm kiếm có title, description, canonical, Open Graph và Twitter Card riêng. Trang tài khoản/tìm kiếm giữ `noindex`; CMS giữ chính sách `noindex` hiện tại.
- Bài viết ưu tiên `seoTitle`; nếu trống, rút gọn headline theo từ xuống tối đa 59 ký tự, không nối thêm thương hiệu vào title. Headline hiển thị và headline trong schema giữ nguyên.
- Description bỏ HTML, chuẩn hóa khoảng trắng và giải mã các entity phổ biến/numeric; dùng nội dung bổ sung khi excerpt ngắn, giới hạn 160 ký tự. Không đảm bảo Google giữ nguyên snippet hoặc tiêu đề.
- Homepage có `WebSite`; bài viết có `NewsArticle`, URL tuyệt đối, tác giả, nhà xuất bản, ngày xuất bản và ngày sửa.
- Ảnh chia sẻ ưu tiên ảnh bài viết/ảnh đại diện nội dung. Route `/social-image` cung cấp PNG 1200×630 dự phòng cho trang thiếu ảnh.
- Ảnh trong thân bài có lazy loading ngay trong HTML server; ảnh không có đủ kích thước dùng khung 16:9 và `object-fit: contain`. Ảnh chân dung bổ sung kích thước và lazy loading. Component ảnh và khung ảnh bài viết đã có lazy loading/khung cố định; ảnh hero vẫn eager/high priority.
- Không sửa sitemap/robots: sitemap truy vấn database bằng `no-store`, cache chia sẻ tối đa 300 giây; bài mới xuất bản tự xuất hiện. Đã xác nhận trực tiếp robots và sitemap trên domain production hoạt động và trỏ đúng domain.

## Trường dữ liệu và triển khai

- `seoTitle?: string`: trường tùy chọn trong Article/API và form CMS; lưu tại `posts.seo_title`. Để trống dùng headline rút gọn. Form nhận tối đa 255 ký tự và khuyến nghị dưới 60.
- `modified_at?: string`: thời điểm sửa bài, lưu tại `posts.modified_at`; không thay đổi khi tăng view/favorite. Bài cũ hoặc chưa chỉnh sửa dùng `published_at` cho `dateModified`.
- Migration `0008_article_seo.sql` thêm hai cột, cho phép chạy lại an toàn theo quy ước migration hiện tại. Phải áp dụng trước khi backend mới xử lý truy vấn; cấu hình production hiện bật `AUTO_MIGRATE` mặc định.
- Giữ `SITE_URL=https://wonderbuzz365.com` khi triển khai. Chưa triển khai hoặc thay đổi dữ liệu production.

## Kiểm chứng và giới hạn

- `npm run build`: thành công.
- `npx tsc --noEmit` tại frontend: thành công, gồm lần kiểm tra sau chỉnh định dạng.
- `npm run lint`: 0 lỗi; 12 cảnh báo `no-img-element` trên các vị trí img hiện hữu.
- `go test ./...`: thành công; các integration test cần MySQL được bỏ qua vì chưa cấu hình `SUNFLOWER_TEST_DB_DSN`. Chưa kiểm chứng migration mới trên MySQL thực tế.
- Assertion chạy trực tiếp với helper SEO: HTML/entities, tiêu đề dài, description 140–160 ký tự, canonical, URL ảnh tương đối, Twitter Card và noindex đều đạt.
- HTTP kiểm tra build production cục bộ: homepage, newsletter, login, authors có đủ metadata; 5 bài mẫu có đủ các trường NewsArticle và title dự phòng 53–58 ký tự; social image trả PNG 200.
- Chưa đo Lighthouse/CrUX thực tế sau triển khai. Khóa khung ảnh nhằm giảm CLS, không phải kết quả đo Core Web Vitals.
- Discover không được bảo đảm chỉ bằng metadata. Google khuyến nghị ảnh đại diện nội dung rộng ít nhất 1200px; thay đổi này không tự tăng độ phân giải ảnh đã upload. Nguồn: https://developers.google.com/search/docs/appearance/google-discover

## Danh sách chính xác file đã sửa/thêm

- `wonderbuzz365/backend/internal/database/migrations/0008_article_seo.sql`
- `wonderbuzz365/backend/internal/domain/models.go`
- `wonderbuzz365/backend/internal/handler/admin.go`
- `wonderbuzz365/backend/internal/repository/news_repo.go`
- `wonderbuzz365/frontend/src/app/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/account/password/page.tsx`
- `wonderbuzz365/frontend/src/app/author/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/authors/page.tsx`
- `wonderbuzz365/frontend/src/app/bookmarks/layout.tsx`
- `wonderbuzz365/frontend/src/app/category/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/forgot-password/page.tsx`
- `wonderbuzz365/frontend/src/app/globals.css`
- `wonderbuzz365/frontend/src/app/layout.tsx`
- `wonderbuzz365/frontend/src/app/login/layout.tsx`
- `wonderbuzz365/frontend/src/app/newsletter/page.tsx`
- `wonderbuzz365/frontend/src/app/p/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/page.tsx`
- `wonderbuzz365/frontend/src/app/register/page.tsx`
- `wonderbuzz365/frontend/src/app/register/verify/page.tsx`
- `wonderbuzz365/frontend/src/app/reset-password/page.tsx`
- `wonderbuzz365/frontend/src/app/search/page.tsx`
- `wonderbuzz365/frontend/src/app/social-image/route.tsx`
- `wonderbuzz365/frontend/src/app/tag/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/components/admin/AdminStoreProvider.tsx`
- `wonderbuzz365/frontend/src/components/admin/PostEditorForm.tsx`
- `wonderbuzz365/frontend/src/components/article/ArticleBodyWithLightbox.tsx`
- `wonderbuzz365/frontend/src/components/authors/AuthorsLeaderboardClient.tsx`
- `wonderbuzz365/frontend/src/components/home/TopAuthorsSection.tsx`
- `wonderbuzz365/frontend/src/lib/seo.ts`
- `wonderbuzz365/frontend/src/types/news.ts`
- `docs/seo-audit.md` (báo cáo này)

## Kiểm tra bổ sung trực tiếp trên website

Đợt kiểm tra tiếp theo ngày 20/12/2026 đọc sitemap production (40 URL, trong đó 21 URL bài viết), lấy mẫu HTML với User-Agent Googlebot và kiểm tra ba ảnh đại diện. Đây là lấy mẫu HTTP, không phải dữ liệu Search Console hoặc phép đo Core Web Vitals.

| Phát hiện | Bằng chứng | Xử lý |
| --- | --- | --- |
| Hai hostname cùng trả nội dung | `https://www.wonderbuzz365.com` và bản không www đều trả 200; www không redirect | Thêm redirect 308 từ www về HTTPS không www; giữ đường dẫn và query string |
| Robots ngăn Google đọc noindex | Production disallow login, search, account, admin…; quy tắc prefix `/search` còn có thể chặn slug bài viết bắt đầu bằng `/search` | Chỉ disallow API; giữ noindex tại các trang HTML nội bộ/tài khoản/tìm kiếm |
| Trang chủ không có H1 | HTML production đếm được 0 H1 | Thêm H1 cho screen reader, giữ bố cục hiện tại |
| Hồ sơ tác giả thiếu nội dung | Hai hồ sơ mẫu không có description vì bio trống; một bio vẫn ghi Sunflower News | Description dự phòng chứa tên tác giả; tiểu sử thực tế cần biên tập viên bổ sung/xác minh, không tự bịa thông tin |
| Một ảnh chưa đủ độ rộng khuyến nghị cho Discover | Bài `/6-animals-living-in-harsh-deserts-the-ultimate-survivors-of-the-sea-of-sand`: ảnh `/uploads/2026/12/9e34c4afca635257.jpg` có kích thước 800×600 | CMS nhắc khi ảnh đại diện rộng dưới 1200px; cần thay ảnh bài này bằng bản gốc lớn hơn |
| Metadata mới chưa xuất hiện trên production | Homepage chưa có canonical/schema, Twitter card vẫn là summary; category/author dùng OG của homepage | Bản sửa đợt trước đã có trong workspace; cần triển khai để có hiệu lực |
| Ngày sửa có thể trước ngày xuất bản khi hẹn giờ | `modified_at` được ghi lúc lưu, trong khi bài có thể xuất bản trong tương lai | Schema/OG dùng ngày sửa không sớm hơn ngày xuất bản; thêm thẻ time và ngày Updated hiển thị khi có sửa sau xuất bản |
| Thiếu breadcrumb có cấu trúc | Bài viết đã có breadcrumb giao diện, nhưng chưa có BreadcrumbList | Bổ sung schema Home → Category → Article; tác giả Organization của bài admin trỏ về homepage cho nhất quán với tên WonderBuzz365 |

Hai ảnh mẫu khác đạt 1600×900 và 1672×941. Không tự phóng to ảnh 800px hoặc thay ảnh production.

URL không tồn tại hiện có `noindex` nhưng trả HTTP 200 do streaming của Next.js (cả Googlebot và Twitterbot). Đã gọi `notFound()` ngay khi giải metadata và trong trang; kiểm chứng cục bộ vẫn có HTTP 200/noindex. Không tuyên bố đã sửa thành 404 thực. Cần theo dõi trạng thái URL trong Search Console; thay cơ chế streaming toàn site không nằm trong đợt thay đổi nhỏ này.

Nguồn Google về noindex: https://developers.google.com/search/docs/crawling-indexing/block-indexing

### File sửa thêm trong đợt bổ sung

- `wonderbuzz365/frontend/next.config.ts`
- `wonderbuzz365/frontend/src/app/robots.ts`
- `wonderbuzz365/frontend/src/app/page.tsx`
- `wonderbuzz365/frontend/src/app/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/author/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/category/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/tag/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/app/p/[slug]/page.tsx`
- `wonderbuzz365/frontend/src/lib/seo.ts`
- `wonderbuzz365/frontend/src/components/admin/PostEditorForm.tsx`
- `docs/seo-audit.md`

### Kiểm chứng bổ sung

- Production build thành công; toàn bộ lint 0 lỗi, 12 cảnh báo img hiện hữu.
- HTTP cục bộ xác nhận redirect www trả 308 đúng Location và giữ query; host chính không redirect vòng lặp.
- Robots cho crawl các trang noindex; login/bookmarks/search/admin vẫn xuất noindex.
- Homepage có đúng một H1; bài mẫu có NewsArticle, BreadcrumbList và thẻ time.
- Helper ngày sửa đạt các tình huống ngày trống, ngày không hợp lệ, sửa trước xuất bản và sửa sau xuất bản.
- Sau khi thêm nhắc kích thước ảnh, chạy lại TypeScript và lint các file liên quan.
- Chưa triển khai production, chưa có dữ liệu Search Console để khẳng định số trang đã được Google lập chỉ mục hoặc nguyên nhân giảm thứ hạng.
