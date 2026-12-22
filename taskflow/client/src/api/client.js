// One shared Axios instance for every request to the backend.
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 60000, // free hosting can take up to a minute to wake up
});

export const TOKEN_KEY = 'taskflow_token';

// Before each request: attach the login token, if we have one.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

// After each response: if our token was rejected, log the user out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = error.config?.headers?.Authorization;
    // Compare with the current token so a late reply from an old session is ignored.
    if (error.response?.status === 401 && sentToken === `Bearer ${localStorage.getItem(TOKEN_KEY)}`) {
      onSessionExpired();
    }
    return Promise.reject(error);
  }
);

// Turns any request error into a sentence we can show the user.
export function getErrorMessage(error) {
  if (error.response) return error.response.data?.message || 'The request failed';
  return 'Cannot reach the server. Check your connection and that the backend is running.';
}

export default api;
