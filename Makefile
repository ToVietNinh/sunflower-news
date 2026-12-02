.PHONY: up down logs mysql-up mysql-down mysql-logs mysql-cli backend-dev backend-test seed frontend-dev

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

mysql-up:
	docker compose -f docker-compose.mysql.yml up -d

mysql-down:
	docker compose -f docker-compose.mysql.yml down

mysql-logs:
	docker compose -f docker-compose.mysql.yml logs -f mysql

mysql-cli:
	docker exec -it sunflower-mysql mysql -u root -prootpassword sunflower_news

backend-dev:
	cd backend && go run ./cmd/api

backend-test:
	cd backend && go test -v ./...

seed:
	cd backend && go run ./cmd/seed

frontend-dev:
	cd frontend && npm run dev
