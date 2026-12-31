import { apiRequest } from './api.js';

function qs(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

export const notesService = {
  list: ({ q, pinned, archived } = {}) => apiRequest(`/notes${qs({ q, pinned, archived })}`),
  get: (id) => apiRequest(`/notes/${id}`),
  create: (payload) => apiRequest('/notes', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => apiRequest(`/notes/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/notes/${id}`, { method: 'DELETE' }),
};

export const taxonomyService = {
  listCategories: () => apiRequest('/taxonomy/categories'),
  createCategory: (payload) => apiRequest('/taxonomy/categories', { method: 'POST', body: JSON.stringify(payload) }),
  deleteCategory: (id) => apiRequest(`/taxonomy/categories/${id}`, { method: 'DELETE' }),
  listTags: () => apiRequest('/taxonomy/tags'),
  createTag: (payload) => apiRequest('/taxonomy/tags', { method: 'POST', body: JSON.stringify(payload) }),
};
