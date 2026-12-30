import API_URL from '../config/api';
import { showError } from './alert';

// Adds the login token to API calls and handles expired sessions in one place.
const nativeFetch = window.fetch.bind(window);
let expiring = false;

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

window.fetch = async (input, options = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (!url.startsWith(API_URL) || /\/(login|logout)$/.test(url)) return nativeFetch(input, options);

  const path = window.location.pathname;
  const key = path.startsWith('/staff') ? 'staffInfo' : path.startsWith('/admin') ? 'userInfo' : null;
  const headers = new Headers(options.headers || {});
  const token = key && read(key)?.token;
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);

  const res = await nativeFetch(input, { ...options, headers });
  if (res.status === 401 && key && headers.has('Authorization') && !expiring) {
    expiring = true;
    localStorage.removeItem(key);
    await showError('Your session has expired. Please log in again.');
    window.location.assign(key === 'staffInfo' ? '/staff-login' : '/admin-login');
  }
  return res;
};

// Replace any broken image with a neutral placeholder.
const fallback = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2381c784'%3E%3Ccircle cx='12' cy='8' r='4'/%3E%3Cpath d='M4 21c0-4 4-6 8-6s8 2 8 6z'/%3E%3C/svg%3E";
window.addEventListener('error', (e) => {
  const img = e.target;
  if (img && img.tagName === 'IMG' && img.src !== fallback) img.src = fallback;
}, true);
