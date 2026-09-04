.PHONY: help install dev build lint test type-check clean \
	docker-up docker-down docker-logs \
	db-generate db-migrate db-deploy db-seed db-studio \
	cv-service-install cv-service-dev cv-service-test \
	mobile-start admin-dev api-dev

help:
	@echo "Mobile Diagnostics & AI Cosmetic Grading Platform — developer commands"
	@echo ""
	@echo "  make install            Install all workspace dependencies (pnpm)"
	@echo "  make dev                Run every app in dev mode (turbo)"
	@echo "  make build              Build every app/package (turbo)"
	@echo "  make lint               Lint every app/package (turbo)"
	@echo "  make test               Run unit/component tests across the workspace"
	@echo "  make type-check         Type-check every TypeScript app/package"
	@echo "  make clean              Remove build outputs across the workspace"
	@echo ""
	@echo "  make docker-up          Start Redis via Docker Compose (Postgres/Auth/Storage are Supabase-hosted)"
	@echo "  make docker-down        Stop and remove those containers"
	@echo "  make docker-logs        Tail logs for the Docker Compose stack"
	@echo ""
	@echo "  make db-generate        Regenerate the Prisma client"
	@echo "  make db-migrate         Apply Prisma migrations in dev mode"
	@echo "  make db-deploy          Apply Prisma migrations in production mode"
	@echo "  make db-seed            Seed roles/demo org/model version"
	@echo "  make db-studio          Open Prisma Studio"
	@echo ""
	@echo "  make api-dev            Run apps/api in watch mode"
	@echo "  make admin-dev          Run apps/admin (Next.js dev server, :3001)"
	@echo "  make mobile-start       Run apps/mobile (Expo dev server)"
	@echo ""
	@echo "  make cv-service-install Create a venv and install apps/cv-service's Python deps"
	@echo "  make cv-service-dev     Run apps/cv-service with uvicorn --reload (:8000)"
	@echo "  make cv-service-test    Run apps/cv-service's Python test suite"

install:
	pnpm install

dev:
	pnpm dev

build:
	pnpm build

lint:
	pnpm lint

test:
	pnpm test

type-check:
	pnpm run type-check

clean:
	pnpm clean

# --- Infra -------------------------------------------------------------------

docker-up:
	docker compose up -d redis

docker-down:
	docker compose down

docker-logs:
	docker compose logs -f

# --- Database ------------------------------------------------------------------

db-generate:
	pnpm --filter @diagnostics/api db:generate

db-migrate:
	pnpm --filter @diagnostics/api db:migrate

db-deploy:
	pnpm --filter @diagnostics/api db:deploy

db-seed:
	pnpm --filter @diagnostics/api db:seed

db-studio:
	pnpm --filter @diagnostics/api db:studio

# --- Per-app dev servers -------------------------------------------------------

api-dev:
	pnpm --filter @diagnostics/api dev

admin-dev:
	pnpm --filter @diagnostics/admin dev

mobile-start:
	pnpm --filter @diagnostics/mobile start

# --- CV service (Python) ------------------------------------------------------

cv-service-install:
	cd apps/cv-service && python3 -m venv .venv && . .venv/bin/activate && pip install --upgrade pip && pip install -r requirements-dev.txt

cv-service-dev:
	cd apps/cv-service && . .venv/bin/activate && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

cv-service-test:
	cd apps/cv-service && . .venv/bin/activate && pip install -q -r requirements-dev.txt && pytest
