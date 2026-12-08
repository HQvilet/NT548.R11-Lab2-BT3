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
