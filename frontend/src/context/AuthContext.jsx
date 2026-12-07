import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TOKEN_KEY, USER_KEY } from '../api/client';

const AuthContext = createContext(null);

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
}

// Holds the session (JWT + basic user info). Stored in localStorage so it survives a page refresh.
export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readUser);
  const [expired, setExpired] = useState(false);

  const login = useCallback((newToken, newUser) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify({ username: newUser?.username, email: newUser?.email }));
    queryClient.clear();
    setExpired(false);
    setToken(newToken);
    setUser({ username: newUser?.username, email: newUser?.email });
  }, [queryClient]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    queryClient.clear(); // drop cached employees so nothing is visible after logout
    setToken(null);
    setUser(null);
  }, [queryClient]);

  // The Axios interceptor fires this event on a 401 from a protected endpoint
  useEffect(() => {
    const onExpired = () => {
      logout();
      setExpired(true);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [logout]);

  // Keep several open tabs in sync (logout in one tab logs out the others)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === TOKEN_KEY) {
        setToken(e.newValue);
        if (!e.newValue) { setUser(null); queryClient.clear(); }
        else setUser(readUser());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [queryClient]);

  const value = useMemo(
    () => ({ token, user, isAuthenticated: !!token, login, logout, expired, clearExpired: () => setExpired(false) }),
    [token, user, login, logout, expired]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
