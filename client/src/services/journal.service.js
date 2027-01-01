import { apiRequest } from './api.js';

function qs(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

export const journalService = {
  getPrompt: () => apiRequest('/journal/prompt'),
  list: ({ q } = {}) => apiRequest(`/journal/entries${qs({ q })}`),
  getCalendar: (month) => apiRequest(`/journal/calendar${qs({ month })}`),
  getByDate: (date) => apiRequest(`/journal/entries/date/${date}`),
  get: (id) => apiRequest(`/journal/entries/${id}`),
  create: (payload) => apiRequest('/journal/entries', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => apiRequest(`/journal/entries/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/journal/entries/${id}`, { method: 'DELETE' }),
};
