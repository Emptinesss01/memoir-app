import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeNoteContent } from './sanitize.js';

test('sanitizer removes scripts and unsafe attributes', () => {
  const dirty = '<h2>Title</h2><p onclick="alert(1)">Hello <strong>world</strong></p><script>alert(1)</script><img src=x onerror=alert(2)>';
  const clean = sanitizeNoteContent(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('onerror'), false);
  assert.equal(clean.includes('<strong>world</strong>'), true);
});

test('sanitizer strips javascript links but keeps safe links', () => {
  const clean = sanitizeNoteContent('<p><a href="javascript:alert(1)">bad</a><a href="https://example.com">good</a></p>');
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('href="https://example.com"'), true);
});
