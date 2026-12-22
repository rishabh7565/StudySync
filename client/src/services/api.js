import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let inMemoryCsrfToken = '';

export function setCsrfToken(token) {
  inMemoryCsrfToken = token || '';
}

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const raw of parts) {
    const item = raw.trim();
    if (item.startsWith(prefix)) {
      return decodeURIComponent(item.slice(prefix.length));
    }
  }
  return '';
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const STATE_CHANGING = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (STATE_CHANGING.has(method)) {
    const token = readCookie('studysync_csrf') || inMemoryCsrfToken;
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const newToken = response?.data?.data?.csrfToken;
    if (newToken) {
      setCsrfToken(newToken);
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export default api;
