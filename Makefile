.PHONY: up down logs mysql-up mysql-down mysql-logs mysql-cli backend-dev backend-test seed frontend-dev prod-db-tunnel prod-db-cli prod-db-backup story-up story-down story-logs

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
	cd wonderbuzz365/backend && go run ./cmd/api

backend-test:
	cd wonderbuzz365/backend && go test -v ./...

seed:
	cd wonderbuzz365/backend && go run ./cmd/seed

frontend-dev:
	cd wonderbuzz365/frontend && npm run dev

# The second site, in storyweb/. Older Docker Compose versions keep the old containers without --force-recreate.
story-up:
	cd storyweb && docker compose up -d --build --force-recreate

story-down:
	cd storyweb && docker compose down

story-logs:
	cd storyweb && docker compose logs -f

# Production DB helpers (pass VPS_HOST and VPS_USER; never hardcode credentials in git)
VPS_PORT ?= 22
VPS_APP_DIR ?= /opt/sunflower-news
VPS_DB_PORT ?= 3307
LOCAL_DB_PORT ?= 13307
SSH_KEY ?= ~/.ssh/sunflower_deploy

prod-db-tunnel:
	@test -n "$(VPS_HOST)" || (echo "Usage: make prod-db-tunnel VPS_HOST=<ip> VPS_USER=<user> [SSH_KEY=~/.ssh/sunflower_deploy]" && exit 1)
	@test -n "$(VPS_USER)" || (echo "Usage: make prod-db-tunnel VPS_HOST=<ip> VPS_USER=<user>" && exit 1)
	@echo "Opening SSH tunnel: 127.0.0.1:$(LOCAL_DB_PORT) -> $(VPS_HOST):127.0.0.1:$(VPS_DB_PORT) (Ctrl+C to close)"
	ssh -N -L 127.0.0.1:$(LOCAL_DB_PORT):127.0.0.1:$(VPS_DB_PORT) -i $(SSH_KEY) -p $(VPS_PORT) $(VPS_USER)@$(VPS_HOST)

prod-db-cli:
	@test -n "$(VPS_HOST)" || (echo "Usage: make prod-db-cli VPS_HOST=<ip> VPS_USER=<user> [SSH_KEY=~/.ssh/sunflower_deploy]" && exit 1)
	@test -n "$(VPS_USER)" || (echo "Usage: make prod-db-cli VPS_HOST=<ip> VPS_USER=<user>" && exit 1)
	ssh -t -i $(SSH_KEY) -p $(VPS_PORT) $(VPS_USER)@$(VPS_HOST) \
		'set -a && . $(VPS_APP_DIR)/.env && set +a && docker exec -it -e MYSQL_PWD="$$MYSQL_PASSWORD" sunflower-mysql mysql -u "$$MYSQL_USER" "$$MYSQL_DATABASE"'

prod-db-backup:
	@test -n "$(VPS_HOST)" || (echo "Usage: make prod-db-backup VPS_HOST=<ip> VPS_USER=<user> [SSH_KEY=~/.ssh/sunflower_deploy]" && exit 1)
	@test -n "$(VPS_USER)" || (echo "Usage: make prod-db-backup VPS_HOST=<ip> VPS_USER=<user>" && exit 1)
	@mkdir -p backups
	@FILE="backups/sunflower_news_$$(date +%Y%m%d_%H%M%S).sql.gz"; \
	echo "Dumping production DB to $$FILE ..."; \
	ssh -i $(SSH_KEY) -p $(VPS_PORT) $(VPS_USER)@$(VPS_HOST) \
		'set -a && . $(VPS_APP_DIR)/.env && set +a && docker exec -e MYSQL_PWD="$$MYSQL_PASSWORD" sunflower-mysql mysqldump --single-transaction --routines --triggers -u "$$MYSQL_USER" "$$MYSQL_DATABASE"' | gzip > "$$FILE"; \
	echo "Saved backup: $$FILE"
