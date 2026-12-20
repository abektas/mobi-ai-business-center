# Business Center API

MAI-01 Business Center API — tenant-isolated backend service. This is **backend-only**; it does not touch the frontend SPA at `src/`.

## Project structure

```
business-center-api/
├── .github/workflows/mai01-d011-api-ci.yml      # CI: lint, typecheck, test, build, secret scan, dependency audit, docker build, mock-guard negative test
├── .eslintrc.cjs                 # ESLint config (TypeScript-aware)
├── Dockerfile                    # Multi-stage, non-root (node:22-alpine)
├── package.json                  # Node.js >=22, ESM, scripts: build/start/dev/lint/typecheck/test
├── tsconfig.json                 # Strict TypeScript, ES2022
└── src/
    └── index.ts                  # HTTP server with fail-closed mock PDP guard
```

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run build` | TypeScript compile (`tsc`) to `dist/` |
| `npm run start` | Run compiled server (`node dist/index.js`) |
| `npm run dev` | Dev mode with `tsx watch` |
| `npm run lint` | ESLint on `src/` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run tests with `tsx src/index.test.ts` |

## Security: Mock PDP guard (R12-3)

Production (`NODE_ENV=production`) must **never** run with `MOCK_PDP`, `SIMULATION_MODE`, or `VAULT_DEV_MODE` enabled. The guard in `src/index.ts` exits immediately with `MOCK_GUARD_VIOLATION` if any of these are set in production.

```bash
# Production + mock PDP — MUST fail:
NODE_ENV=production MOCK_PDP=true node dist/index.js  # exits 1

# Production only — OK:
NODE_ENV=production node dist/index.js  # starts normally
```

CI enforces this with a negative test (`mock-guard-negative` job): `npm run build` + `NODE_ENV=production MOCK_PDP=true node dist/index.js` must exit non-zero.

## CI pipeline

`.github/workflows/mai01-d011-api-ci.yml` runs:

| Job | What it checks |
|-----|---------------|
| `lint` | `npm run lint` |
| `typecheck` | `npm run typecheck` |
| `test` | `npm test` |
| `build` | `npm run build` |
| `secret-scan` | `gitleaks` (no secrets in code) |
| `dependency-audit` | `npm audit` + `npm audit --production` (no high/critical vulns in production) |
| `docker-build` | `docker build` from `Dockerfile` |
| `mock-guard-negative` | Production + `MOCK_PDP=true` must fail to start |
| `spa-regression` | SPA unit tests + production build |

## Docker

Multi-stage build (`node:22-alpine`):

- **Builder stage**: installs deps, compiles TypeScript to `dist/`
- **Runner stage**: non-root `nodejs` user (UID 1001), copies only `dist/`, exposes port 8080, healthcheck on `/`

```bash
docker build -t business-center-api:prod -f business-center-api/Dockerfile business-center-api
```

## R12 rules preserved

- Migration `DOWN` is **never** used as a rollback step (see architecture §9, breakdown D-01.2)
- `pg_advisory_xact_lock` is **mandatory** for audit append serialization (architecture E4)
- `tenant_audit_signing_key` is tenant-scoped, Vault-only (breakdown D-01.9)
- Tenant-per-DB isolation (breakdown D-01.2)
