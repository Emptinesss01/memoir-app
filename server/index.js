import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './database/index.js';
import authRoutes from './routes/auth.routes.js';
import notesRoutes from './routes/notes.routes.js';
import taxonomyRoutes from './routes/taxonomy.routes.js';
import journalRoutes from './routes/journal.routes.js';
import bookmarksRoutes from './routes/bookmarks.routes.js';
import collectionsRoutes from './routes/collections.routes.js';
import searchRoutes from './routes/search.routes.js';
import relationsRoutes from './routes/relations.routes.js';
import recentRoutes from './routes/recent.routes.js';
import statsRoutes from './routes/stats.routes.js';
import settingsRoutes from './routes/settings.routes.js';

const app = express();
const port = Number(process.env.PORT || 3001);
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/taxonomy', taxonomyRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/bookmarks', bookmarksRoutes);
app.use('/api/collections', collectionsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/relations', relationsRoutes);
app.use('/api/recent', recentRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/account', settingsRoutes);

app.use('/api', (_req, res) => res.status(404).json({ errors: { api: 'Route not found.' } }));

if (process.env.NODE_ENV === 'production') {
  const clientDist = path.resolve(__dirname, '../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ errors: { server: 'Something went wrong. Please try again.' } });
});

export default app;

const isMainModule = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  app.listen(port, () => console.log(`Memoir API listening on http://localhost:${port}`));
}
