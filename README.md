# Memoir

**Your thoughts, stories, and knowledge in one place.**

Memoir is a personal knowledge management and journaling application for capturing notes, daily reflections, bookmarks, categories, tags, collections, related ideas, and activity statistics.

## Features

- Secure registration, login, logout, and persistent sessions
- Personalized dashboard with totals, recent activity, writing activity, top tags, and quick actions
- Notes with rich text editing, categories, tags, pinning, archiving, restore, and search
- Journal entries with moods, tags, writing prompts, search, and calendar view
- Bookmark library with URL validation, descriptions, tags, collections, search, and copy/open actions
- Dedicated Collections page for creating, renaming, deleting, and browsing bookmark collections
- Global search across notes, journal entries, and bookmarks with type and date filters
- Related content links between notes and journal entries
- Recently accessed content tracking
- Statistics dashboard with writing activity and mood/tag insights
- Light and dark themes
- Profile, password, preferences, JSON export, and account deletion settings
- Responsive desktop and mobile layouts

## Tech stack

- React 19
- Vite
- React Router
- Express
- SQLite via `better-sqlite3`
- HTTP-only cookie JWT sessions
- bcrypt password hashing
- Lucide React icons
- Playwright for browser end-to-end tests (dev only)

## Project structure

```text
memoir-app/
├── client/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── layouts/
│       ├── hooks/
│       ├── services/
│       ├── context/
│       ├── utils/
│       └── styles/
└── server/
    ├── controllers/
    ├── routes/
    ├── middleware/
    ├── services/
    ├── database/
    └── utils/
├── e2e/                  # Playwright end-to-end tests
└── playwright.config.js
```

## Prerequisites

- Node.js 20 or newer
- npm

## Setup

From the project root:

```bash
cp .env.example .env
npm install
npm --prefix client install
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
npm install
npm --prefix client install
```

Generate a strong JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Place the generated value in `.env`:

```env
JWT_SECRET=your-generated-secret
```

Do not commit `.env`.

## Development

```bash
npm run dev
```

This starts:

- React/Vite client: `http://localhost:5173`
- Express API: `http://localhost:3001`

Vite proxies `/api` requests to the Express server during development.

## Verification

```bash
npm test                  # unit + API integration tests (temporary SQLite DB)
npm --prefix client run lint
npm run build
```

`npm test` covers validation, sanitization, and a full API integration suite (auth, CRUD, search, privacy, settings, export, account deletion) against a temporary database.

For browser end-to-end tests, install the browser once and then run:

```bash
npm run e2e:install
npm run test:e2e
```

`npm run test:e2e` builds the client, starts the production server on port 3100 with a throwaway database, and runs the Playwright smoke suite in `e2e/`.

## Production build

```bash
npm run build
NODE_ENV=production npm start
```

On Windows PowerShell:

```powershell
npm run build
$env:NODE_ENV="production"
npm start
```

The Express server serves `client/dist` when `NODE_ENV=production`.

## Deploying to Railway

Memoir deploys to Railway as a single service (React client is served by Express in production).

1. Push the repository to GitHub.
2. In Railway, create a new project → **Deploy from GitHub repo** → select `memoir-app`.
3. Add a persistent volume so SQLite data survives redeploys:
   - Service → **Settings → Volumes → Add Volume**
   - Mount path: `/data`
4. Set environment variables (Service → **Variables**):

   ```env
   NODE_ENV=production
   JWT_SECRET=<long-random-secret>
   DATABASE_PATH=/data/memoir.db
   CLIENT_URL=https://<your-railway-domain>
   ```

5. Generate a public domain: Service → **Settings → Networking → Generate Domain**.
6. Deploy. Railway builds the client (`npm run build`) and starts the API (`npm start`); `/api/health` is the healthcheck.

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> Without a volume, SQLite data is stored on Railway's ephemeral filesystem and is lost on every redeploy. The volume is required for a real deployment.

## Environment variables

```env
NODE_ENV=development
PORT=3001
CLIENT_URL=http://localhost:5173
DATABASE_PATH=./data/memoir.db
JWT_SECRET=replace-with-a-long-random-secret
```

For production, set:

- `NODE_ENV=production`
- A strong unique `JWT_SECRET`
- The deployed client URL in `CLIENT_URL`
- A persistent `DATABASE_PATH` if your host does not preserve the default location

## Security notes

- Passwords are hashed with bcrypt.
- Authentication uses HTTP-only cookies.
- JWTs are signed with `JWT_SECRET`.
- Every protected API route verifies the authenticated user.
- All user-owned records are filtered by `user_id`.
- Rich text content is sanitized server-side before storage.
- Bookmark URLs are restricted to HTTP and HTTPS.
- Account deletion requires password confirmation.
- JSON export does not include password hashes.
- Auth endpoints (register/login) are rate limited per IP.

## Current implementation status

All planned development stages have been implemented:

1. Project foundation
2. Main interface
3. Notes management
4. Journal
5. Bookmark library
6. Organization and search
7. Statistics and settings
8. Testing and finalization
