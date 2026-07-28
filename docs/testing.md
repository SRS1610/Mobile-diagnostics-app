# Testing guide

This guide covers running the automated test suites and manually exercising
each app in this monorepo.

## 1. Install and start infra

```bash
pnpm install
make docker-up          # Postgres, Redis, MinIO via Docker Compose
make db-generate
make db-migrate
make db-seed
```

The seed script creates a demo tenant with a seeded admin login:

- Email: `admin@demo-refurb-co.test`
- Password: `ChangeMe123!`

## 2. Automated tests

### TypeScript workspace (api, admin, mobile, sdk, types)

```bash
pnpm test                                    # unit/component tests across the workspace (turbo)
pnpm --filter @diagnostics/api test:e2e      # backend e2e tests against a real Postgres instance
pnpm run type-check                          # tsc --noEmit across every package
pnpm lint                                    # eslint across every package
```

### CV service (Python)

The Python test suite lives at `apps/cv-service/tests/` and covers the
deterministic image-quality gate, the confidence-aggregation logic, model
registry fallback behavior when no trained weights are on disk, and the
FastAPI routes (auth, image-quality/pose/inspection endpoints, model
listing) with outbound image fetches mocked via `respx` — no live network
calls or trained weights are required to run it.

```bash
make cv-service-install   # one-time: creates apps/cv-service/.venv and installs requirements-dev.txt
make cv-service-test      # installs any new dev deps, then runs pytest
```

Or manually:

```bash
cd apps/cv-service
. .venv/bin/activate
pytest -v
```

## 3. Running each app

```bash
make api-dev        # NestJS backend, watch mode, http://localhost:3000
make admin-dev       # Next.js admin dashboard, http://localhost:3001
make mobile-start     # Expo dev server (scan the QR code with Expo Go)
make cv-service-dev  # FastAPI CV service, http://localhost:8000
```

## 4. Manual API testing

With `make api-dev` running, log in and use the returned JWT for subsequent
requests:

```bash
curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@demo-refurb-co.test","password":"ChangeMe123!"}'

curl -s http://localhost:3000/devices \
  -H "Authorization: Bearer <token-from-login>"
```

## 5. Manual admin testing

Start `make admin-dev`, open `http://localhost:3001`, then in the browser
console set the token the app expects (until a login page is wired to the
same `/auth/login` call):

```js
localStorage.setItem('diagnostics.token', '<token-from-login>');
```

Reload the page to browse cosmetic inspections, model versions, and
retraining queues as an authenticated user.

## 6. Manual mobile testing

Start `make mobile-start`, then open the project in Expo Go (Android is the
primary target platform) by scanning the printed QR code. Log in with the
seeded credentials and walk through a full diagnostic session, including at
least one `AUTOMATED`, one `MANUAL`, and one `HYBRID` adapter test, plus the
camera capture flow for cosmetic grading.
