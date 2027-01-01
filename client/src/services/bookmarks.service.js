import { apiRequest } from './api.js';

function qs(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

export const bookmarksService = {
  list: ({ q, collectionId } = {}) => apiRequest(`/bookmarks${qs({ q, collectionId })}`),
  get: (id) => apiRequest(`/bookmarks/${id}`),
  create: (payload) => apiRequest('/bookmarks', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => apiRequest(`/bookmarks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/bookmarks/${id}`, { method: 'DELETE' }),
};

export const collectionsService = {
  list: () => apiRequest('/collections'),
  create: (payload) => apiRequest('/collections', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => apiRequest(`/collections/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/collections/${id}`, { method: 'DELETE' }),
};
