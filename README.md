# Billcheap Engineering Project

NestJS API for user authentication, bill payments, wallets, and transaction
ledger operations. It uses PostgreSQL through Prisma and the `@prisma/adapter-pg`
driver, with Safe Haven for the current bill-purchase flow.

## Requirements

- Node.js and pnpm
- PostgreSQL
- Sandbox credentials for provider integrations when running the seed

## Setup

Install dependencies:

```bash
pnpm install
```

Create a `.env` file in the project root. The application loads this file at
startup; do not commit it. The following variables are required by application
configuration:

```dotenv
HOSTNAME=localhost
NODE_ENV=development
ENVIRONMENT=development
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/billcheap
ENCRYPTION_KEY1=<encryption-key>
REDIS_HOST=localhost
ALLOWED_ORIGINS=http://localhost:3000
JWT_SECRET=<jwt-secret>
JWT_EXPIRE_AT=15m
JWT_REFRESH_SECRET=<refresh-secret>
JWT_REFRESH_EXPIRE_AT=7d
```

Use strong, unique secrets for `ENCRYPTION_KEY1` and the JWT keys.

## Prisma

The multi-file Prisma schema is in [`prisma/schema`](./prisma/schema), and the
existing migration history is in [`prisma/migrations`](./prisma/migrations).

Validate the schema and generate the client:

```bash
pnpm exec prisma validate
pnpm exec prisma generate
```

The schema cleanup does not update or apply database migrations. Review and
create an appropriate migration before applying schema changes to a database.

### Seed data

The seed command resets data in several tables before inserting seed records.
Run it only against a disposable local database:

```bash
pnpm exec prisma db seed
```

Provider configs in the seed are sandbox-only. Seeding also requires
`ENCRYPTION_KEY1` and sandbox credentials/URLs for the configured providers:

- Reloadly: `RELOADLY_HOSTNAME`, `RELOADLY_CLIENT_ID_TEST`,
  `RELOADLY_CLIENT_SECRET_TEST`
- Safe Haven: `SAFE_HAVEN_API_URL_TEST`, `SAFE_HAVEN_OAUTHID_TEST`,
  `SAFE_HAVEN_PRIVATE_KEY_TEST`, `SAFE_HAVEN_WEBHOOK_URL_TEST`
- Kuda: `KUDA_API_URL_TEST`, `KUDA_AUTH_EMAIL`, `KUDA_API_KEY_TEST`

## Run the application

```bash
# Development
pnpm start:dev

# Production build and start
pnpm build
pnpm start:prod
```

The server listens on `PORT` (default `3000`).

## API routes

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/auth/register` | Register a user |
| `POST` | `/auth/login` | Authenticate a user |
| `GET` | `/bills/categories` | List bill categories |
| `GET` | `/bills/billers` | List billers |
| `POST` | `/bills/process` | Purchase a bill |
| `GET` | `/transaction/list/all` | List the authenticated user's transactions |

Authentication routes are public. Other routes use the application's JWT guard.

## Checks

```bash
pnpm build
pnpm lint
pnpm test
pnpm test:e2e
```
