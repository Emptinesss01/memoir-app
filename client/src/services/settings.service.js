import { apiRequest } from './api.js';

export const accountService = {
  getSettings: () => apiRequest('/account/settings'),
  updateSettings: (payload) => apiRequest('/account/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
  updateProfile: (payload) => apiRequest('/account/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  updatePassword: (payload) => apiRequest('/account/password', { method: 'PATCH', body: JSON.stringify(payload) }),
  exportData: () => apiRequest('/account/export'),
  deleteAccount: (payload) => apiRequest('/account/account', { method: 'DELETE', body: JSON.stringify(payload) }),
};

export const statsService = {
  get: () => apiRequest('/stats'),
};
