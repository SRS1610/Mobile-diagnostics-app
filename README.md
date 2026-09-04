# Mobile Diagnostics & AI Cosmetic Grading Platform

Monorepo for a device-diagnostics and AI-assisted cosmetic-grading platform for
smartphones. Technicians run guided hardware/button tests and capture
structured images of a device; a computer-vision service detects cosmetic
defects (cracks, scratches, dents, chips, paint wear, housing damage) and
proposes a cosmetic grade with a confidence score. Reviewers can override any
AI grading decision, and reviewer feedback feeds a retraining loop for the CV
model.

## Architectural principles

- **Deterministic diagnostics stay deterministic.** Hardware/button/sensor/
  connectivity test outcomes are explicit, rule-evaluated, and fully
  auditable — no AI in that path.
- **AI assists cosmetic grading only.** Computer vision produces defect
  detections and a suggested grade; it never becomes ground truth by itself.
- **Every AI prediction carries a model version and a confidence score.**
  Low-confidence predictions are routed to human review automatically.
- **Final grading always supports manual override**, and every override is
  attributed and logged for audit and future retraining.

## Monorepo layout

```
apps/
  api/         NestJS + Prisma + PostgreSQL — system of record, RBAC, workflow orchestration
  mobile/      React Native (Expo) — technician-facing diagnostics & capture app (Android-first)
  admin/       Next.js + Tailwind + shadcn/ui — reviewer/admin dashboard
  cv-service/  FastAPI + PyTorch abstractions — cosmetic inspection inference service

packages/
  types/       Shared TypeScript domain types/enums/contracts
  config/      Shared tsconfig/eslint presets
  sdk/         Typed API client consumed by admin + mobile
  ui/          Shared UI primitives reusable across admin/mobile (web-safe subset)
```

## Stack

- **Monorepo:** Turborepo + pnpm workspaces
- **Backend:** NestJS, Prisma, Redis, BullMQ
- **Mobile:** React Native (Expo), Android-first
- **Admin:** Next.js (App Router), Tailwind CSS, shadcn/ui
- **CV service:** FastAPI, Python, PyTorch (behind a swappable model-registry abstraction)
- **Postgres, Auth, and object storage:** Supabase

## Getting started (dev)

```bash
pnpm install
cp .env.example .env   # fill in the Supabase DATABASE_URL/DIRECT_URL and SUPABASE_* keys — see docs/testing.md
docker compose up -d redis
pnpm --filter api db:generate
pnpm --filter api db:migrate
pnpm --filter api db:seed
pnpm dev
```

This starts the API on `:3000`, the admin dashboard on `:3001`, and the CV
service on `:8000`. Run the mobile app separately via Expo:

```bash
pnpm --filter mobile start
```

## Development phases

**MVP (this repo targets):** multi-tenant auth + RBAC, device intake, guided
hardware/button/image-capture flows, cosmetic inference abstraction,
review/override workflow, report generation, admin list/detail views,
reviewer feedback capture, model-version linkage, audit logging.

**Phase 2 (stubbed, not built out):** iOS parity, deeper OEM integrations,
automated battery-health enrichment, active learning, video-based inspection,
partner API integrations.

## Contributing

See `packages/config` for shared lint/type-check rules and `Makefile` for
common developer commands.
