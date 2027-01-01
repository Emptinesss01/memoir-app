import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl, validateBookmark, validateJournalEntry, validateNote, validateRegistration } from './validation.js';

test('registration validation rejects weak passwords and invalid email', () => {
  const { errors } = validateRegistration({ email: 'bad', password: 'short', displayName: '' });
  assert.ok(errors.email);
  assert.ok(errors.password);
  assert.ok(errors.displayName);
});

test('note validation normalizes tags and rejects oversized titles', () => {
  const valid = validateNote({ title: '  Hello  ', content: '<p>Hi</p>', tags: ['Work', 'ideas', ''] });
  assert.deepEqual(valid.value.tags, ['work', 'ideas']);
  const invalid = validateNote({ title: 'x'.repeat(201), content: '' });
  assert.ok(invalid.errors.title);
});

test('journal validation requires a real date and known mood', () => {
  assert.ok(validateJournalEntry({ entryDate: '2026-02-30', mood: 'great' }).errors.entryDate);
  assert.ok(validateJournalEntry({ entryDate: '2026-01-01', mood: 'unknown' }).errors.mood);
  assert.equal(validateJournalEntry({ entryDate: '2026-01-01', mood: 'good' }).value.mood, 'good');
});

test('bookmark URL normalization accepts domains and rejects unsafe schemes', () => {
  assert.equal(normalizeUrl('example.com/path'), 'https://example.com/path');
  assert.equal(normalizeUrl('https://example.com'), 'https://example.com/');
  assert.equal(normalizeUrl('javascript:alert(1)'), null);
  assert.equal(normalizeUrl('ftp://example.com'), null);
  const valid = validateBookmark({ url: 'example.com', title: '', description: '' });
  assert.equal(valid.value.url, 'https://example.com/');
});
