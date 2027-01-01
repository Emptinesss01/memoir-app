import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const databaseFile = `data/test-memoir-${process.pid}-${Date.now()}.db`;

process.env.DATABASE_PATH = databaseFile;
process.env.JWT_SECRET = 'integration-test-secret-with-at-least-32-characters';
process.env.NODE_ENV = 'test';

const { default: app } = await import('./index.js');
const { default: db } = await import('./database/index.js');

let server;
let baseUrl;
const state = {};

function cookieHeader(response) {
  const setCookies = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : [response.headers.get('set-cookie')].filter(Boolean);
  return setCookies.map((cookie) => cookie.split(';')[0]).join('; ');
}

async function api(route, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;

  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let json = null;
  const text = await response.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }

  return { status: response.status, json, headers: response.headers };
}

async function createUser(username, displayName) {
  const email = `${username}-${process.pid}-${Date.now()}@example.com`;
  const password = 'integration-password';
  const response = await api('/api/auth/register', {
    method: 'POST',
    body: { email, password, displayName },
  });
  assert.equal(response.status, 201);
  return {
    email,
    password,
    displayName,
    user: response.json.user,
    cookie: cookieHeader(response),
  };
}

before(async () => {
  server = app.listen(0);
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
  db.close();

  const absoluteDatabasePath = path.resolve(projectRoot, databaseFile);
  await Promise.all([
    fs.rm(absoluteDatabasePath, { force: true }),
    fs.rm(`${absoluteDatabasePath}-wal`, { force: true }),
    fs.rm(`${absoluteDatabasePath}-shm`, { force: true }),
  ]);
});

test('health and authentication flow', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'ok');

  const invalidRegistration = await api('/api/auth/register', {
    method: 'POST',
    body: { email: 'not-an-email', password: 'short', displayName: '' },
  });
  assert.equal(invalidRegistration.status, 400);

  state.userA = await createUser('alpha', 'Alpha User');

  const me = await api('/api/auth/me', { cookie: state.userA.cookie });
  assert.equal(me.status, 200);
  assert.equal(me.json.user.email, state.userA.email);
  assert.equal(me.json.user.displayName, 'Alpha User');
  assert.equal(me.json.user.password_hash, undefined);

  const anonymousNotes = await api('/api/notes');
  assert.equal(anonymousNotes.status, 401);

  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: state.userA.email, password: 'wrong-password' },
  });
  assert.equal(badLogin.status, 401);

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { email: state.userA.email, password: state.userA.password },
  });
  assert.equal(login.status, 200);
  state.userA.cookie = cookieHeader(login);

  const logout = await api('/api/auth/logout', { method: 'POST', cookie: state.userA.cookie });
  assert.equal(logout.status, 204);

  const relogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: state.userA.email, password: state.userA.password },
  });
  assert.equal(relogin.status, 200);
  state.userA.cookie = cookieHeader(relogin);
});

test('notes CRUD, taxonomy, sanitization, pinning, archiving, and search', async () => {
  const category = await api('/api/taxonomy/categories', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { name: 'Integration Category', color: '#123456' },
  });
  assert.equal(category.status, 201);
  state.categoryId = category.json.category.id;

  const tag = await api('/api/taxonomy/tags', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { name: 'Integration' },
  });
  assert.equal(tag.status, 201);

  const created = await api('/api/notes', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: {
      title: 'Integration Note',
      content: '<h2>Hello</h2><p>Memoir integration <strong>works</strong>.</p><script>alert("x")</script><a href="javascript:alert(1)">bad</a>',
      categoryId: state.categoryId,
      tags: ['Integration', 'Test'],
      isPinned: true,
    },
  });
  assert.equal(created.status, 201);
  state.note = created.json.note;
  assert.equal(state.note.categoryName, 'Integration Category');
  assert.deepEqual(state.note.tags, ['integration', 'test']);
  assert.equal(state.note.content.includes('<script'), false);
  assert.equal(state.note.content.includes('javascript:'), false);
  assert.equal(state.note.content.includes('<strong>works</strong>'), true);

  const detail = await api(`/api/notes/${state.note.id}`, { cookie: state.userA.cookie });
  assert.equal(detail.status, 200);

  const search = await api('/api/notes?q=Memoir%20integration', { cookie: state.userA.cookie });
  assert.equal(search.status, 200);
  assert.equal(search.json.notes.some((note) => note.id === state.note.id), true);

  const pinned = await api('/api/notes?pinned=true', { cookie: state.userA.cookie });
  assert.equal(pinned.json.notes[0]?.id, state.note.id);

  const archived = await api(`/api/notes/${state.note.id}`, {
    method: 'PATCH',
    cookie: state.userA.cookie,
    body: { isArchived: true },
  });
  assert.equal(archived.status, 200);
  assert.equal(archived.json.note.isArchived, true);

  const activeList = await api('/api/notes', { cookie: state.userA.cookie });
  assert.equal(activeList.json.notes.some((note) => note.id === state.note.id), false);

  const archivedList = await api('/api/notes?archived=true', { cookie: state.userA.cookie });
  assert.equal(archivedList.json.notes.some((note) => note.id === state.note.id), true);

  const restored = await api(`/api/notes/${state.note.id}`, {
    method: 'PATCH',
    cookie: state.userA.cookie,
    body: { isArchived: false, isPinned: false },
  });
  assert.equal(restored.status, 200);
  assert.equal(restored.json.note.isArchived, false);

  const disposable = await api('/api/notes', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { title: 'Disposable Note', content: 'Delete me.' },
  });
  assert.equal(disposable.status, 201);
  const deleted = await api(`/api/notes/${disposable.json.note.id}`, {
    method: 'DELETE',
    cookie: state.userA.cookie,
  });
  assert.equal(deleted.status, 204);
  const missing = await api(`/api/notes/${disposable.json.note.id}`, { cookie: state.userA.cookie });
  assert.equal(missing.status, 404);
});

test('journal entries, moods, duplicate dates, calendar, and by-date lookup', async () => {
  const prompt = await api('/api/journal/prompt', { cookie: state.userA.cookie });
  assert.equal(prompt.status, 200);

  const invalidMood = await api('/api/journal/entries', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { entryDate: '2024-01-15', content: 'Bad mood', mood: 'ecstatic' },
  });
  assert.equal(invalidMood.status, 400);

  const created = await api('/api/journal/entries', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: {
      entryDate: '2024-01-15',
      title: 'Journal Integration Entry',
      content: '<p>Journal integration <em>works</em>.</p><script>alert("x")</script>',
      mood: 'good',
      tags: ['journal-integration'],
    },
  });
  assert.equal(created.status, 201);
  state.journalEntry = created.json.entry;
  assert.equal(state.journalEntry.mood, 'good');
  assert.equal(state.journalEntry.content.includes('<script'), false);

  const duplicate = await api('/api/journal/entries', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { entryDate: '2024-01-15', content: 'Duplicate' },
  });
  assert.equal(duplicate.status, 409);

  const detail = await api(`/api/journal/entries/${state.journalEntry.id}`, { cookie: state.userA.cookie });
  assert.equal(detail.status, 200);

  const updated = await api(`/api/journal/entries/${state.journalEntry.id}`, {
    method: 'PATCH',
    cookie: state.userA.cookie,
    body: { mood: 'low' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.json.entry.mood, 'low');

  const calendar = await api('/api/journal/calendar?month=2024-01', { cookie: state.userA.cookie });
  assert.equal(calendar.status, 200);
  assert.equal(calendar.json.entries.some((entry) => entry.id === state.journalEntry.id), true);

  const byDate = await api('/api/journal/entries/date/2024-01-15', { cookie: state.userA.cookie });
  assert.equal(byDate.status, 200);
  assert.equal(byDate.json.entry.id, state.journalEntry.id);

  const search = await api('/api/journal/entries?q=Journal%20integration', { cookie: state.userA.cookie });
  assert.equal(search.json.entries.some((entry) => entry.id === state.journalEntry.id), true);

  const secondEntry = await api('/api/journal/entries', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { entryDate: '2024-01-16', content: 'A second integration day.', mood: 'good' },
  });
  assert.equal(secondEntry.status, 201);
});

test('bookmark collections, URL validation, filtering, and collection deletion', async () => {
  const collection = await api('/api/collections', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { name: 'Reading List', description: 'Saved articles' },
  });
  assert.equal(collection.status, 201);
  state.collection = collection.json.collection;

  const duplicateCollection = await api('/api/collections', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { name: 'Reading List' },
  });
  assert.equal(duplicateCollection.status, 409);

  const invalidUrl = await api('/api/bookmarks', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { url: 'javascript:alert(1)', title: 'Bad link' },
  });
  assert.equal(invalidUrl.status, 400);

  const created = await api('/api/bookmarks', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: {
      url: 'example.com/integration-resource',
      title: '',
      description: 'Integration bookmark resource',
      collectionId: state.collection.id,
      tags: ['bookmark-integration'],
    },
  });
  assert.equal(created.status, 201);
  state.bookmark = created.json.bookmark;
  assert.equal(state.bookmark.url, 'https://example.com/integration-resource');
  assert.equal(state.bookmark.title, 'example.com');
  assert.equal(state.bookmark.collectionName, 'Reading List');

  const detail = await api(`/api/bookmarks/${state.bookmark.id}`, { cookie: state.userA.cookie });
  assert.equal(detail.status, 200);

  const filtered = await api(`/api/bookmarks?collectionId=${state.collection.id}`, { cookie: state.userA.cookie });
  assert.equal(filtered.json.bookmarks.some((bookmark) => bookmark.id === state.bookmark.id), true);

  const disposable = await api('/api/bookmarks', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: { url: 'https://example.com/delete-me', title: 'Delete Me' },
  });
  assert.equal(disposable.status, 201);
  const deletedBookmark = await api(`/api/bookmarks/${disposable.json.bookmark.id}`, {
    method: 'DELETE',
    cookie: state.userA.cookie,
  });
  assert.equal(deletedBookmark.status, 204);

  const deletedCollection = await api(`/api/collections/${state.collection.id}`, {
    method: 'DELETE',
    cookie: state.userA.cookie,
  });
  assert.equal(deletedCollection.status, 204);

  const orphaned = await api(`/api/bookmarks/${state.bookmark.id}`, { cookie: state.userA.cookie });
  assert.equal(orphaned.status, 200);
  assert.equal(orphaned.json.bookmark.collectionId, null);
  assert.equal(orphaned.json.bookmark.collectionName, null);
});

test('global search, relations, recent items, and statistics', async () => {
  const relation = await api('/api/relations', {
    method: 'POST',
    cookie: state.userA.cookie,
    body: {
      sourceType: 'note',
      sourceId: state.note.id,
      targetType: 'journal',
      targetId: state.journalEntry.id,
    },
  });
  assert.equal(relation.status, 201);

  const noteRelations = await api(`/api/relations/note/${state.note.id}`, { cookie: state.userA.cookie });
  assert.equal(noteRelations.status, 200);
  assert.equal(noteRelations.json.relations.length, 1);
  assert.equal(noteRelations.json.relations[0].otherType, 'journal');
  assert.equal(noteRelations.json.relations[0].otherId, state.journalEntry.id);

  const journalRelations = await api(`/api/relations/journal/${state.journalEntry.id}`, { cookie: state.userA.cookie });
  assert.equal(journalRelations.json.relations[0].direction, 'incoming');

  const search = await api('/api/search?q=integration', { cookie: state.userA.cookie });
  assert.equal(search.status, 200);
  assert.equal(search.json.results.notes.some((item) => item.id === state.note.id), true);
  assert.equal(search.json.results.journal.some((item) => item.id === state.journalEntry.id), true);
  assert.equal(search.json.results.bookmarks.some((item) => item.id === state.bookmark.id), true);

  const bookmarkOnly = await api('/api/search?q=integration&type=bookmark', { cookie: state.userA.cookie });
  assert.equal(bookmarkOnly.json.results.bookmarks.length > 0, true);
  assert.equal(bookmarkOnly.json.results.notes.length, 0);
  assert.equal(bookmarkOnly.json.results.journal.length, 0);

  const journalDateRange = await api('/api/search?q=integration&type=journal&from=2024-01-01&to=2024-01-31', { cookie: state.userA.cookie });
  assert.equal(journalDateRange.json.results.journal.some((item) => item.id === state.journalEntry.id), true);
  const outsideRange = await api('/api/search?q=integration&type=journal&from=2025-01-01', { cookie: state.userA.cookie });
  assert.equal(outsideRange.json.results.journal.length, 0);

  const recent = await api('/api/recent', { cookie: state.userA.cookie });
  assert.equal(recent.status, 200);
  const recentTypes = new Set(recent.json.items.map((item) => item.type));
  assert.equal(recentTypes.has('note'), true);
  assert.equal(recentTypes.has('journal'), true);
  assert.equal(recentTypes.has('bookmark'), true);

  const stats = await api('/api/stats', { cookie: state.userA.cookie });
  assert.equal(stats.status, 200);
  assert.equal(stats.json.totals.notes >= 1, true);
  assert.equal(stats.json.totals.journalEntries >= 1, true);
  assert.equal(stats.json.totals.bookmarks >= 1, true);
  assert.equal(stats.json.topTags.some((tag) => tag.name === 'integration'), true);
  assert.equal(stats.json.moodDistribution.some((mood) => mood.mood === 'good'), true);
  assert.equal(stats.json.moodDistribution.some((mood) => mood.mood === 'low'), true);

  const invalidDelete = await api('/api/relations', {
    method: 'DELETE',
    cookie: state.userA.cookie,
  });
  assert.equal(invalidDelete.status, 400);

  const removed = await api(
    `/api/relations?sourceType=note&sourceId=${state.note.id}&targetType=journal&targetId=${state.journalEntry.id}`,
    { method: 'DELETE', cookie: state.userA.cookie },
  );
  assert.equal(removed.status, 204);
  const emptyRelations = await api(`/api/relations/note/${state.note.id}`, { cookie: state.userA.cookie });
  assert.equal(emptyRelations.json.relations.length, 0);
});

test('data privacy between users', async () => {
  state.userB = await createUser('beta', 'Beta User');

  const userBNotes = await api('/api/notes', { cookie: state.userB.cookie });
  assert.equal(userBNotes.json.notes.some((note) => note.id === state.note.id), false);

  const crossNote = await api(`/api/notes/${state.note.id}`, { cookie: state.userB.cookie });
  assert.equal(crossNote.status, 404);
  const crossPatch = await api(`/api/notes/${state.note.id}`, {
    method: 'PATCH',
    cookie: state.userB.cookie,
    body: { title: 'Hijacked' },
  });
  assert.equal(crossPatch.status, 404);
  const crossDelete = await api(`/api/notes/${state.note.id}`, {
    method: 'DELETE',
    cookie: state.userB.cookie,
  });
  assert.equal(crossDelete.status, 404);

  const userBJournal = await api('/api/journal/entries', {
    method: 'POST',
    cookie: state.userB.cookie,
    body: { entryDate: '2024-02-01', content: 'Beta private entry' },
  });
  assert.equal(userBJournal.status, 201);

  const crossRelation = await api('/api/relations', {
    method: 'POST',
    cookie: state.userB.cookie,
    body: {
      sourceType: 'note',
      sourceId: state.note.id,
      targetType: 'journal',
      targetId: userBJournal.json.entry.id,
    },
  });
  assert.equal(crossRelation.status, 404);

  const userBSearch = await api('/api/search?q=integration', { cookie: state.userB.cookie });
  assert.equal(userBSearch.json.results.notes.some((item) => item.title === 'Integration Note'), false);
  assert.equal(userBSearch.json.results.journal.some((item) => item.title === 'Journal Integration Entry'), false);
  assert.equal(userBSearch.json.results.bookmarks.some((item) => item.title === 'example.com'), false);

  const userBStats = await api('/api/stats', { cookie: state.userB.cookie });
  assert.equal(userBStats.json.totals.notes, 0);
  assert.equal(userBStats.json.totals.bookmarks, 0);
});

test('settings, profile, password change, and JSON export', async () => {
  const initialSettings = await api('/api/account/settings', { cookie: state.userA.cookie });
  assert.equal(initialSettings.status, 200);
  assert.equal(initialSettings.json.settings.theme, 'light');

  const updatedSettings = await api('/api/account/settings', {
    method: 'PATCH',
    cookie: state.userA.cookie,
    body: { theme: 'dark', defaultMood: 'okay', writingPreferences: { editorWidth: 'wide' } },
  });
  assert.equal(updatedSettings.status, 200);
  assert.equal(updatedSettings.json.settings.theme, 'dark');
  assert.equal(updatedSettings.json.settings.defaultMood, 'okay');
  assert.equal(updatedSettings.json.settings.writingPreferences.editorWidth, 'wide');

  const profile = await api('/api/account/profile', {
    method: 'PATCH',
    cookie: state.userA.cookie,
    body: { displayName: 'Alpha Integration' },
  });
  assert.equal(profile.status, 200);
  assert.equal(profile.json.user.displayName, 'Alpha Integration');

  const wrongPassword = await api('/api/account/password', {
    method: 'PATCH',
    cookie: state.userA.cookie,
    body: { currentPassword: 'wrong-password', newPassword: 'replacement-password' },
  });
  assert.equal(wrongPassword.status, 400);

  const passwordChange = await api('/api/account/password', {
    method: 'PATCH',
    cookie: state.userA.cookie,
    body: { currentPassword: state.userA.password, newPassword: 'replacement-password' },
  });
  assert.equal(passwordChange.status, 204);

  const oldLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: state.userA.email, password: state.userA.password },
  });
  assert.equal(oldLogin.status, 401);

  const newLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: state.userA.email, password: 'replacement-password' },
  });
  assert.equal(newLogin.status, 200);
  state.userA.cookie = cookieHeader(newLogin);
  state.userA.password = 'replacement-password';

  const exported = await api('/api/account/export', { cookie: state.userA.cookie });
  assert.equal(exported.status, 200);
  assert.equal(exported.headers.get('content-disposition').includes('memoir-export-'), true);
  assert.equal(exported.json.profile.length, 1);
  assert.equal(exported.json.profile[0].password_hash, undefined);
  assert.equal(exported.json.notes.some((note) => note.id === state.note.id), true);
  assert.equal(exported.json.journalEntries.some((entry) => entry.id === state.journalEntry.id), true);
  assert.equal(exported.json.bookmarks.some((bookmark) => bookmark.id === state.bookmark.id), true);
  assert.equal(exported.json.settings.length, 1);
});

test('account deletion requires password and removes access', async () => {
  const wrongDelete = await api('/api/account/account', {
    method: 'DELETE',
    cookie: state.userB.cookie,
    body: { password: 'wrong-password' },
  });
  assert.equal(wrongDelete.status, 400);

  const deleteAccount = await api('/api/account/account', {
    method: 'DELETE',
    cookie: state.userB.cookie,
    body: { password: state.userB.password },
  });
  assert.equal(deleteAccount.status, 204);

  const deletedUser = await api('/api/auth/me', { cookie: state.userB.cookie });
  assert.equal(deletedUser.status, 401);

  const survivingUser = await api('/api/auth/me', { cookie: state.userA.cookie });
  assert.equal(survivingUser.status, 200);
});
