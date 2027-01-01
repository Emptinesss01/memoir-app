import { apiRequest } from './api.js';

function qs(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

export const searchService = {
  global: ({ q, type, from, to } = {}) => apiRequest(`/search${qs({ q, type, from, to })}`),
};

export const relationsService = {
  list: (type, id) => apiRequest(`/relations/${type}/${id}`),
  create: (payload) => apiRequest('/relations', { method: 'POST', body: JSON.stringify(payload) }),
  remove: ({ sourceType, sourceId, targetType, targetId }) =>
    apiRequest(`/relations${qs({ sourceType, sourceId, targetType, targetId })}`, { method: 'DELETE' }),
};

export const recentService = {
  list: () => apiRequest('/recent'),
};
