# Pastebin Lite

A small, unlisted text-sharing app built with Next.js App Router, TypeScript, Tailwind CSS, Prisma 6, and PostgreSQL. Pastes can expire at a selected time or after a maximum number of successful views.

## Requirements

- Node.js 20+
- A PostgreSQL database (Neon is recommended)

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set `DATABASE_URL` and `DIRECT_URL` to your Neon connection strings. Neon names these `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct); the Prisma CLI loads `.env.local` or `.env` and uses `DATABASE_URL_UNPOOLED` as `DIRECT_URL` when one is not explicitly set. The Prisma Neon adapter uses the pooled URL at runtime, while migrations use the direct URL. Keep local env files private; they are ignored by Git.

3. Install runs `prisma generate` automatically. You can also generate Prisma Client manually and apply the development migration:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon pooled PostgreSQL connection string used by the app. Include `sslmode=require`. |
| `DIRECT_URL` | Yes | Direct, non-pooled PostgreSQL URL used by Prisma migrations. The Prisma CLI can derive this from Neon’s `DATABASE_URL_UNPOOLED`. Include `sslmode=require`. |
| `NEXT_PUBLIC_BASE_URL` | No | Canonical public origin used when creating share links. Defaults to the current request origin. Set this in production if you use a custom domain. |

Never commit database URLs or credentials.

## Database and deployment

The Prisma schema is in `prisma/schema.prisma`; migrations are in `prisma/migrations`. Timestamp fields use PostgreSQL `TIMESTAMPTZ(3)`. For a production database, set both database variables in the Vercel project's environment settings, then apply committed migrations before routing traffic:

```bash
npm run db:deploy
```

Deploy the Next.js app to Vercel with the Node.js runtime. Vercel's `DATABASE_URL` should use Neon's pooled endpoint for serverless connection reuse; set `DIRECT_URL` to the same value as Neon's `DATABASE_URL_UNPOOLED` for schema changes. Set `NEXT_PUBLIC_BASE_URL` to the canonical HTTPS origin when appropriate. Do not run `prisma migrate dev` against production.

## Tests and checks

The focused service tests use an in-memory repository and do not require a live database:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The concurrency test exercises the service against an atomic in-memory repository. Production view-limit enforcement is a single parameterized PostgreSQL `UPDATE ... WHERE ... RETURNING` statement, which lets PostgreSQL serialize competing requests without exceeding the configured limit.

## API

- `POST /api/pastes` accepts `{ "content": "...", "expiresAt": "optional ISO 8601 timestamp", "maxViews": 3 }` and returns `201` with `{ "data": { "id": "...", "url": "..." } }`.
- `GET /api/pastes/[id]` returns the paste and view metadata in `{ "data": ... }`. A successful retrieval increments `viewCount`; unavailable and invalid IDs return `404` with an `{ "error": ... }` body.

Expiration and view limits are enforced at retrieval time. Expired and exhausted pastes are not incremented or returned. IDs are generated with Node's cryptographically secure random bytes.
