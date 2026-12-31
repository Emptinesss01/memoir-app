# memoir-app
A personal knowledge management and journaling application for organizing notes, memories, bookmarks, and daily reflections.

## Stage 1 status

The project foundation is implemented: React/Vite client, Express API, SQLite schema, and secure cookie-based authentication.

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
