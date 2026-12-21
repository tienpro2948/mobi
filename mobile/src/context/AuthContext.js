import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth.api';
import { setUnauthorizedHandler } from '../api/client';
import { clearToken, readToken, saveToken } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  const logout = useCallback(async () => {
    await clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));

    let active = true;
    (async () => {
      try {
        const token = await readToken();
        if (token) {
          const res = await authApi.me();
          if (active) setUser(res.data.data.user);
        }
      } catch (err) {
        if (err.response?.status === 401) await clearToken();
      } finally {
        if (active) setBooting(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (identifier, password) => {
    const res = await authApi.login(identifier, password);
    const { token, user: loggedIn } = res.data.data;
    await saveToken(token);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const value = useMemo(() => ({ user, booting, login, logout }), [user, booting, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được dùng bên trong AuthProvider');
  return ctx;
}