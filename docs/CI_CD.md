# Hướng dẫn CI/CD (GitHub Actions + GHCR + VPS)

Dự án sử dụng 1 workflow thống nhất **CI/CD** (`.github/workflows/ci-cd.yml`), tự động chạy khi `push` hoặc tạo `pull_request` vào `master` / `main` (và hỗ trợ chạy tay qua `workflow_dispatch`):

1. **CI** (chạy trên cả `push` và `pull_request`):
   - `backend`: `go mod verify`, `go vet`, `go test -race -v ./...`, build binary `./cmd/api` và `./cmd/seed`.
   - `frontend`: `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
2. **Docker Build & Push (`docker`)** (chạy sau khi `backend` + `frontend` pass):
   - Kiểm tra `docker compose config` và build 2 Docker image (`backend`, `frontend`).
   - Trên `pull_request`: chỉ build kiểm tra (`push: false`).
   - Trên `push` vào `master` / `main` (hoặc chạy tay): push lên **GitHub Container Registry (GHCR)**:
     - `ghcr.io/<owner>/sunflower-news-backend:latest` và `:sha-<7chars>`
     - `ghcr.io/<owner>/sunflower-news-frontend:latest` và `:sha-<7chars>`
3. **Deploy (`deploy`)** (chạy sau `docker` trên `push` vào `master` / `main`):
   - SSH lên VPS, upload `docker-compose.prod.yml`, pull image mới nhất và khởi chạy lại container.
   - Nếu chưa cấu hình VPS secrets, bước này sẽ tự động bỏ qua (skip) mà không làm fail workflow.

---

## 1. Cấu hình GitHub Secrets & Variables

Vào **Repository → Settings → Secrets and variables → Actions**:

### Repository Secrets (bắt buộc để bật tự động deploy VPS)
| Secret | Bắt buộc | Mô tả |
| --- | --- | --- |
| `VPS_HOST` | Có | IP hoặc domain của VPS (vd: `103.x.x.x`) |
| `VPS_USER` | Có | User SSH trên VPS có quyền chạy `docker` (vd: `ubuntu` hoặc `deploy`) |
| `VPS_SSH_KEY` | Có | Nội dung SSH private key (OpenSSH format) tương ứng với public key đã thêm vào `~/.ssh/authorized_keys` trên VPS |
| `VPS_PORT` | Không | Cổng SSH (mặc định `22`) |
| `VPS_APP_DIR` | Không | Thư mục triển khai trên VPS (mặc định `/opt/sunflower-news`) |

### Repository Variables (tùy chọn, khuyến nghị đặt cho production)
| Variable | Mô tả |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | URL công khai của Backend API được nhúng vào bundle Next.js lúc build (vd: `https://api.example.com` hoặc `http://<VPS_IP>:8080`). Mặc định: `http://localhost:8080`. |

> **Lưu ý về GHCR:** Workflow dùng sẵn `GITHUB_TOKEN` của GitHub Actions nên không cần tạo thêm token riêng. Bạn có thể kiểm tra mục **Settings → Actions → General → Workflow permissions** (mặc định đã đủ vì workflow khai báo `packages: write`).

---

## 2. Chuẩn bị lần đầu trên VPS

1. Cài Docker & Docker Compose plugin, và cho phép user deploy chạy Docker:
   ```bash
   sudo usermod -aG docker "$USER"
   ```
2. Tạo thư mục ứng dụng và file `.env` production (từ `.env.example`):
   ```bash
   sudo mkdir -p /opt/sunflower-news
   sudo chown -R "$USER":"$USER" /opt/sunflower-news
   cd /opt/sunflower-news
   ```
   Tạo `/opt/sunflower-news/.env` với các giá trị thật (đổi mật khẩu và `JWT_SECRET` mạnh):
   ```env
   FRONTEND_PORT=3000
   BACKEND_PORT=8080
   MYSQL_HOST_PORT=3307

   MYSQL_ROOT_PASSWORD=CHANGE_ME_STRONG_ROOT_PASSWORD
   MYSQL_DATABASE=sunflower_news
   MYSQL_USER=sunflower
   MYSQL_PASSWORD=CHANGE_ME_STRONG_DB_PASSWORD

   APP_ENV=production
   APP_PUBLIC_URL=https://api.example.com
   CORS_ALLOWED_ORIGINS=https://example.com
   JWT_SECRET=CHANGE_ME_AT_LEAST_32_CHARS_RANDOM_SECRET
   AUTO_MIGRATE=true
   AUTO_SEED=false

   NEXT_PUBLIC_API_URL=https://api.example.com
   ```
3. Push code mới lên `master` (hoặc vào **Actions → CD → Run workflow**) để triển khai tự động.

---

## 3. Rollback phiên bản cũ trên VPS (khi cần)

Mỗi lần deploy đều gắn tag theo commit (`sha-<7chars>`). Để quay về bản trước đó trên VPS:

```bash
cd /opt/sunflower-news
IMAGE_TAG=sha-<commit-cu> docker compose -f docker-compose.prod.yml up -d
```
