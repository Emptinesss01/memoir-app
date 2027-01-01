const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 10;

export function validateRegistration({ email, password, displayName }) {
  const errors = {};
  const normalizedEmail = email?.trim().toLowerCase() ?? '';
  const normalizedDisplayName = displayName?.trim() ?? '';

  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 254) {
    errors.email = 'Enter a valid email address.';
  }
  if (!normalizedDisplayName || normalizedDisplayName.length > 80) {
    errors.displayName = 'Display name must be between 1 and 80 characters.';
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
    errors.password = `Password must be between ${MIN_PASSWORD_LENGTH} and 128 characters.`;
  }

  return { errors, value: { email: normalizedEmail, displayName: normalizedDisplayName, password } };
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email?.trim()) errors.email = 'Email is required.';
  if (!password) errors.password = 'Password is required.';
  return { errors };
}

export function validateNote(input = {}) {
  const errors = {};
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const content = typeof input.content === 'string' ? input.content : '';
  const categoryId = input.categoryId ?? null;
  const tags = Array.isArray(input.tags) ? input.tags.filter((t) => typeof t === 'string').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20) : [];

  if (!title || title.length > 200) errors.title = 'Title is required and must be 200 characters or fewer.';
  if (content.length > 100000) errors.content = 'Content is too large.';
  if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) errors.categoryId = 'Invalid category.';

  return { errors, value: { title, content, categoryId, tags, isPinned: !!input.isPinned, isArchived: !!input.isArchived } };
}

export function validateNotePatch(input = {}) {
  const errors = {};
  const value = {};
  if (input.title !== undefined) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (!title || title.length > 200) errors.title = 'Title is required and must be 200 characters or fewer.';
    else value.title = title;
  }
  if (input.content !== undefined) {
    if (typeof input.content !== 'string' || input.content.length > 100000) errors.content = 'Invalid content.';
    else value.content = input.content;
  }
  if (input.categoryId !== undefined) {
    if (input.categoryId !== null && (!Number.isInteger(input.categoryId) || input.categoryId < 1)) errors.categoryId = 'Invalid category.';
    else value.categoryId = input.categoryId;
  }
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags)) errors.tags = 'Tags must be an array.';
    else value.tags = input.tags.filter((t) => typeof t === 'string').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20);
  }
  if (input.isPinned !== undefined) value.isPinned = !!input.isPinned;
  if (input.isArchived !== undefined) value.isArchived = !!input.isArchived;
  return { errors, value };
}

export function validateCategory(input = {}) {
  const errors = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const color = typeof input.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(input.color) ? input.color : '#64748b';
  if (!name || name.length > 60) errors.name = 'Category name is required and must be 60 characters or fewer.';
  return { errors, value: { name, color } };
}

export function validateTag(input = {}) {
  const errors = {};
  const name = typeof input.name === 'string' ? input.name.trim().toLowerCase() : '';
  if (!name || name.length > 40 || !/^[a-z0-9][a-z0-9\s_-]*$/.test(name)) {
    errors.name = 'Tag must be 1-40 characters using letters, numbers, spaces, dashes, or underscores.';
  }
  return { errors, value: { name } };
}

export function normalizeUrl(input) {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function validateBookmark(input = {}, { partial = false } = {}) {
  const errors = {};
  const value = {};

  if (!partial || input.url !== undefined) {
    const url = normalizeUrl(input.url);
    if (!url) errors.url = 'Enter a valid http(s) URL.';
    else value.url = url;
  }
  if (!partial || input.title !== undefined) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (title.length > 200) errors.title = 'Title must be 200 characters or fewer.';
    else value.title = title;
  }
  if (!partial || input.description !== undefined) {
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    if (description.length > 2000) errors.description = 'Description must be 2000 characters or fewer.';
    else value.description = description;
  }
  if (!partial || input.collectionId !== undefined) {
    const collectionId = input.collectionId ?? null;
    if (collectionId !== null && (!Number.isInteger(collectionId) || collectionId < 1)) errors.collectionId = 'Invalid collection.';
    else value.collectionId = collectionId;
  }
  if (!partial || input.tags !== undefined) {
    value.tags = Array.isArray(input.tags)
      ? input.tags.filter((t) => typeof t === 'string').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20)
      : [];
  }

  return { errors, value };
}

export function validateCollection(input = {}, { partial = false } = {}) {
  const errors = {};
  const value = {};
  if (!partial || input.name !== undefined) {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name || name.length > 80) errors.name = 'Collection name is required and must be 80 characters or fewer.';
    else value.name = name;
  }
  if (!partial || input.description !== undefined) {
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    if (description.length > 500) errors.description = 'Description must be 500 characters or fewer.';
    else value.description = description;
  }
  return { errors, value };
}

export const MOODS = ['great', 'good', 'okay', 'low', 'rough'];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidEntryDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function normalizeTags(input) {
  if (!Array.isArray(input)) return [];
  return input.filter((t) => typeof t === 'string').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20);
}

export function validateJournalEntry(input = {}, { partial = false } = {}) {
  const errors = {};
  const value = {};

  if (!partial || input.title !== undefined) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (title.length > 200) errors.title = 'Title must be 200 characters or fewer.';
    else value.title = title;
  }
  if (!partial || input.content !== undefined) {
    const content = typeof input.content === 'string' ? input.content : '';
    if (content.length > 100000) errors.content = 'Content is too large.';
    else value.content = content;
  }
  if (!partial || input.entryDate !== undefined) {
    const entryDate = typeof input.entryDate === 'string' ? input.entryDate : '';
    if (!isValidEntryDate(entryDate)) errors.entryDate = 'A valid date (YYYY-MM-DD) is required.';
    else value.entryDate = entryDate;
  }
  if (!partial || input.mood !== undefined) {
    const mood = typeof input.mood === 'string' ? input.mood : '';
    if (mood && !MOODS.includes(mood)) errors.mood = 'Invalid mood.';
    else value.mood = mood || null;
  }
  if (!partial || input.tags !== undefined) {
    value.tags = normalizeTags(input.tags);
  }

  return { errors, value };
}
