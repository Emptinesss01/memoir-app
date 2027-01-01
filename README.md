# memoir-app
A personal knowledge management and journaling application for organizing notes, memories, bookmarks, and daily reflections.

## Current status

Stages 1–7 are implemented: authentication, application shell, notes, journal, bookmarks, collections, global search, related content, statistics, themes, settings, data export, and account deletion.

Remaining roadmap work: final testing, README polish, and deployment instructions.

## Prerequisites

- Node.js 20 or newer
- npm

## Setup

```bash
cp .env.example .env
npm install
npm --prefix client install
```

Generate a strong JWT secret and place it in `.env`. The example value is only a placeholder.

## Development

```bash
npm run dev
```

The client runs at `http://localhost:5173` and the API at `http://localhost:3001`. Vite proxies `/api` requests to the Express server.

## Verification

```bash
npm run build
npm --prefix client run lint
```

## Current architecture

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
```
