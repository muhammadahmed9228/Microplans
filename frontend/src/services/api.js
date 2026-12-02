import axios from 'axios';
import { toast } from 'react-toastify';
import i18n from '../i18n/i18n';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  withCredentials: true, // Crucial for sending/receiving secure HTTP-only cookies
});

// Associate each request with the session that started it, so a late 401
// cannot log out a user who has already signed in again.
const storedSession = () => {
  try { return JSON.parse(window.localStorage.getItem('pcp-auth') || 'null'); }
  catch { return null; }
};
let redirectingExpiredSession = false;
api.interceptors.request.use(config => {
  config.sessionTokenAtStart = storedSession()?.accessToken || null;
  return config;
});

// Intercept responses to handle global errors cleanly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error);
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';

    // Define routes that shouldn't trigger global error toasts or redirects on 401
    const isAuthRoute = /\/auth\/(?:uci|aic|team)\/(?:login|register)(?:[/?]|$)/.test(requestUrl);

    // Handle 401 Unauthorized errors globally
    if (status === 401) {
      // Skip redirection if we are already on the login page or hitting auth routes
      const currentSession = storedSession();
      const sameSession = (currentSession?.accessToken || null) === originalRequest?.sessionTokenAtStart;
      if (!isAuthRoute && sameSession && !redirectingExpiredSession && !['/login', '/team/login', '/register'].includes(window.location.pathname)) {
        redirectingExpiredSession = true;
        const loginPath = currentSession?.user?.role === 'FieldTeam' ? '/team/login' : '/login';
        try { window.localStorage.removeItem('pcp-auth'); } catch { /* Storage may be unavailable. */ }
        toast.error(i18n.t('sessionExpired'));
        window.location.replace(loginPath);
        return Promise.reject(error);
      }
      if (!sameSession || redirectingExpiredSession) return Promise.reject(error);
    }

    // Show generic error toasts for other errors (skip if it's an expected auth check)
    if (!isAuthRoute) {
      const message = error.response?.data?.message || i18n.t('unexpectedError');
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

export default api;
