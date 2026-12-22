// Holds "who is logged in" so any component can read it without passing props.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchMe, loginUser, registerUser } from '../api/auth.js';
import { setSessionExpiredHandler, TOKEN_KEY } from '../api/client.js';

const USER_KEY = 'taskflow_user';
const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return localStorage.getItem(TOKEN_KEY) ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const saveSession = useCallback(({ token, user }) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    setUser(user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(logout);
    // On page load, confirm the stored token is still valid. A 401 logs out via
    // the interceptor; other errors (server down) are shown by the pages.
    if (localStorage.getItem(TOKEN_KEY)) {
      fetchMe().then(setUser).catch(() => {});
    }
  }, [logout]);

  const login = async (data) => saveSession(await loginUser(data));
  const register = async (data) => saveSession(await registerUser(data));

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
