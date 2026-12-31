const API_BASE = '/api';

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
    ...options,
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.errors?.form || data.errors?.server || Object.values(data.errors ?? {})[0] || 'Request failed.';
    const error = new Error(Array.isArray(message) ? message[0] : message);
    error.errors = data.errors ?? {};
    error.status = response.status;
    throw error;
  }
  return data;
}
