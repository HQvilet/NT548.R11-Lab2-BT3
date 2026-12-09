# Microservices Demo (service-a & service-b)

Hai microservice Node.js độc lập sử dụng Docker để test giao tiếp giữa các service (CI/CD sẽ bổ sung sau).

## Cấu trúc

- `service-a/` (port `3001`): Gateway/Order service, gọi sang `service-b` qua `SERVICE_B_URL`.
  - `GET /health`
  - `GET /api/info`
  - `GET /api/orders` (gọi `GET ${SERVICE_B_URL}/api/items`)
- `service-b/` (port `3002`): Items/Catalog service.
  - `GET /health`
  - `GET /api/items`
  - `GET /api/items/:id`
- `docker-compose.yml`: Chạy cả 2 service trên cùng bridge network `microservice-net`.
- `k8s/`: Kubernetes manifests (`Deployment` và `Service`) cho `service-a` và `service-b`.
- `.github/workflows/ci-cd.yml`: Pipeline CI/CD tự động hóa test, SonarQube, Trivy, build/push Docker image (GHCR) và deploy lên Kubernetes.
- `sonar-project.properties`: Cấu hình quét chất lượng mã nguồn cho SonarQube.

## Chạy bằng Docker Compose

```bash
docker compose up --build -d
```

Kiểm tra các endpoint:

```bash
curl http://localhost:3002/health
curl http://localhost:3002/api/items
curl http://localhost:3001/health
curl http://localhost:3001/api/orders
```

Dừng các container:

```bash
docker compose down
```

## Chạy unit test

```bash
cd service-a && npm test
cd service-b && npm test
```

## Quy trình CI/CD với GitHub Actions

Workflow được định nghĩa tại `.github/workflows/ci-cd.yml` gồm 6 giai đoạn (tự động lọc chỉ chạy cho service có thay đổi):

0. **Changes (`dorny/paths-filter`)**: Phát hiện thay đổi trong `service-a/**`, `k8s/service-a/**` hoặc `service-b/**`, `k8s/service-b/**` (khi chạy `workflow_dispatch` sẽ chạy cả 2 service).
1. **Test**: Chạy unit test (`npm test`) cho service có thay đổi.
2. **Trivy Source & K8s Scan**: Quét lỗ hổng dependency, misconfiguration (`k8s/`, `Dockerfile`) và secret bị lộ trong mã nguồn.
3. **SonarQube Code Quality**: Phân tích chất lượng mã nguồn dựa trên `sonar-project.properties`.
4. **Build, Scan & Push**: Build Docker image cho từng service, quét bảo mật image bằng **Trivy** (`CRITICAL`, `HIGH`), và push lên GitHub Container Registry (`ghcr.io`) khi push vào nhánh `main`.
5. **Deploy to Local Kubernetes**: Chạy trên **GitHub Actions Self-Hosted Runner** (`runs-on: self-hosted`) để áp dụng manifest trong `k8s/`, cập nhật image theo commit SHA và kiểm tra trạng thái rollout trên cụm Kubernetes local.

### GitHub Secrets cần cấu hình

Vào **Settings -> Secrets and variables -> Actions** trên repository GitHub và thêm:

- `SONAR_TOKEN`: Token xác thực từ SonarQube / SonarCloud.
- `SONAR_HOST_URL`: URL của SonarQube server (ví dụ `https://sonarcloud.io` hoặc URL server tự host).

### Cấu hình Kubernetes Local + Self-Hosted Runner (Windows)

1. **Khởi động Docker Desktop và cụm Kubernetes local (`kind` hoặc Docker Desktop Kubernetes)**:
   - Mở **Docker Desktop** và chờ engine khởi động xong.
   - Kiểm tra cụm `kind` hiện có hoặc tạo mới:
     ```powershell
     kubectl cluster-info
     # Nếu chưa có cluster:
     kind create cluster --name microservice
     ```
2. **Cài đặt GitHub Actions Self-Hosted Runner trên máy Windows**:
   - Trên GitHub repo, vào **Settings -> Actions -> Runners -> New self-hosted runner**.
   - Chọn **Windows** (x64) và chạy lần lượt các lệnh tải, giải nén, `./config.cmd` (dùng token GitHub cấp), và `./run.cmd` (hoặc cài làm Windows Service).
3. **Quyền pull image từ GHCR**:
   - Nếu repository ở chế độ **Private**, vào **Packages** trên GitHub chuyển visibility của `service-a` và `service-b` sang **Public** (hoặc tạo `imagePullSecret` trong Kubernetes) để cụm local pull được image `ghcr.io/...`.

### Triển khai thủ công lên Kubernetes (local/cluster)

```bash
kubectl apply -f k8s/service-b/
kubectl apply -f k8s/service-a/
kubectl get pods,svc
```
