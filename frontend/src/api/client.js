import axios from 'axios';

// Base URL of the Express backend, e.g. http://localhost:5000 (visible to the browser - never put secrets here)
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const TOKEN_KEY = 'token';
export const USER_KEY = 'user';

// One shared Axios instance for the whole app
const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  timeout: 15000
});

// Attach "Authorization: Bearer <jwt>" to every request when a token exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 from a protected endpoint means the token is missing/invalid/expired:
// tell the AuthContext to clear the session and send the user to /login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthCall = url.startsWith('/user/');
    if (status === 401 && !isAuthCall) {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    return Promise.reject(error);
  }
);

// Builds the full URL of a stored profile picture ("/uploads/abc.png")
export const pictureUrl = (path) => (path ? `${API_URL}${path}` : null);

export default api;
