# Pastebin Lite

A lightweight, unlisted text-sharing application built with Next.js App Router, TypeScript, Tailwind CSS, Prisma 6, and PostgreSQL.

Create text pastes, share them using unique links, and control how long they remain available through expiration times and view limits.

**Live Demo:** https://pastebin-lite-gold.vercel.app/  
**GitHub Repository:** https://github.com/Anjali-27066/pastebin-lite

## Features

- Create and share text pastes using unique URLs.
- No account or authentication required.
- Unlisted pastes accessible only to people with the share link.
- Configurable expiration options: never, 1 hour, 1 day, 7 days, and 30 days.
- Optional maximum view limits.
- Atomic view counting to prevent concurrent requests from exceeding the configured view limit.
- Automatic rejection of expired or exhausted pastes.
- Copy-to-clipboard functionality.
- Responsive interface for desktop and mobile devices.
- PostgreSQL persistence using Neon.
- Input validation and appropriate API error responses.

## Tech Stack

- **Frontend:** Next.js 16, React, TypeScript, Tailwind CSS
- **Backend:** Next.js App Router API routes
- **Database:** PostgreSQL (Neon)
- **ORM:** Prisma 6
- **Database Adapter:** Prisma Neon adapter
- **Testing:** Vitest
- **Deployment:** Vercel

## Requirements

- Node.js 20 or later
- npm
- A PostgreSQL database (Neon recommended)
- Git

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/Anjali-27066/pastebin-lite.git
cd pastebin-lite
```

### 2. Install dependencies

```bash
npm install
```

Prisma Client generation runs automatically through the project's `postinstall` script.

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the following variables:

```env
DATABASE_URL="your-neon-pooled-connection-string"
DIRECT_URL="your-neon-direct-connection-string"
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
```

For Neon:

- `DATABASE_URL` should use the pooled connection endpoint.
- `DIRECT_URL` should use the direct, unpooled connection endpoint.
- Both connection strings should include `sslmode=require`.

The Prisma configuration can also derive `DIRECT_URL` from Neon's `DATABASE_URL_UNPOOLED` environment variable when `DIRECT_URL` is not explicitly provided.

Keep `.env`, `.env.local`, and all other files containing database credentials private. Never commit actual connection strings or passwords.

### 4. Generate Prisma Client and apply migrations

Generate Prisma Client:

```bash
npm run db:generate
```

Apply development migrations:

```bash
npm run db:migrate
```

### 5. Start the development server

```bash
npm run dev
```

Open:

http://localhost:3000

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Pooled Neon PostgreSQL connection string used by the application at runtime. |
| `DIRECT_URL` | Yes, or derivable | Direct, unpooled PostgreSQL connection string used for database migrations. |
| `DATABASE_URL_UNPOOLED` | Alternative | Neon direct connection variable used by the Prisma configuration to derive `DIRECT_URL` when needed. |
| `NEXT_PUBLIC_BASE_URL` | No | Canonical public application URL used when generating share links. Defaults to the current request origin when not configured. |

## Database

The Prisma schema is located at:

```text
prisma/schema.prisma
```

Database migrations are stored in:

```text
prisma/migrations/
```

The database uses PostgreSQL `TIMESTAMPTZ(3)` for timestamp fields to ensure consistent expiration handling.

### Migration Commands

Generate Prisma Client:

```bash
npm run db:generate
```

Create and apply a development migration:

```bash
npm run db:migrate
```

Apply committed migrations in production:

```bash
npm run db:deploy
```

Use `npm run db:deploy` for production deployments. Do not use `prisma migrate dev` against the production database.

## Deployment

The application is deployed on Vercel and uses Neon PostgreSQL.

**Live Application:** https://pastebin-lite-gold.vercel.app/

### Vercel Configuration

1. Import the GitHub repository into Vercel.
2. Select Next.js as the framework preset.
3. Keep the default build and output settings.
4. Configure the required environment variables:
   - `DATABASE_URL`: Neon pooled connection string.
   - `DIRECT_URL`: Neon direct connection string.
5. Set `NEXT_PUBLIC_BASE_URL` to the canonical HTTPS application URL if needed.
6. Ensure the production database migrations have been applied before deploying application changes that depend on them.
7. Deploy the application.

Do not expose database credentials in source code, GitHub, or public documentation.

## Tests and Quality Checks

The project uses Vitest for automated tests.

Run the test suite:

```bash
npm test
```

Run TypeScript type checking:

```bash
npm run typecheck
```

Run ESLint:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

### Verification Results

The implementation was verified with:

- 15 automated tests passing.
- TypeScript type checking passing.
- ESLint passing.
- Production build completing successfully.
- Prisma schema validation passing.
- Neon PostgreSQL integration and live application testing.
- Paste creation and retrieval.
- Expiration and view-limit enforcement.
- Concurrent retrieval testing to verify atomic view counting.

The service tests use an in-memory repository and do not require a live database.

Production view-limit enforcement uses a single parameterized PostgreSQL `UPDATE ... WHERE ... RETURNING` statement. This allows PostgreSQL to serialize competing requests without exceeding the configured view limit.

## API Documentation

### Create a Paste

**Endpoint:**

```http
POST /api/pastes
```

**Request Body:**

```json
{
  "content": "Hello, Pastebin Lite!",
  "expiresAt": "optional ISO 8601 timestamp",
  "maxViews": 3
}
```

`expiresAt` and `maxViews` are optional.

**Successful Response:**

HTTP `201 Created`

```json
{
  "data": {
    "id": "generated-paste-id",
    "url": "https://example.com/generated-paste-id"
  }
}
```

### Retrieve a Paste

**Endpoint:**

```http
GET /api/pastes/[id]
```

Returns the paste content and associated view metadata.

A successful retrieval increments the view count.

**Unavailable or Invalid Paste:**

HTTP `404 Not Found`

```json
{
  "error": "Paste not found or unavailable"
}
```

Expired pastes and pastes that have reached their maximum view limit are not returned or incremented.

## Application Behavior

- Paste IDs are generated using Node.js cryptographically secure random bytes.
- Pastes are unlisted by default and do not require user accounts.
- Expiration is enforced at retrieval time.
- Maximum view limits are enforced during retrieval.
- Concurrent requests cannot exceed the configured view limit.
- Unavailable pastes return an appropriate not-found response.

## Project Structure

```text
pastebin-lite/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── app/
│   │   ├── [id]/
│   │   ├── api/
│   │   │   └── pastes/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── not-found.tsx
│   │   └── page.tsx
│   └── lib/
│       ├── paste-repository.ts
│       ├── pastes.ts
│       └── prisma.ts
├── .env.example
├── .gitignore
├── package.json
├── prisma.config.ts
├── vitest.config.mts
└── README.md
```

## License

This project was created as a software development assignment.

---

**Pastebin Lite — Simple. Private. Shareable.**