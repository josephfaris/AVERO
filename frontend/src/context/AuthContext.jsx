import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  cachedApiRequest,
  getAdminToken,
  invalidateApiCache,
  setAdminToken,
} from '../lib/api';

const AuthContext = createContext(null);
const ADMIN_PROFILE_CACHE_KEY = 'avero_admin_profile_v1';

function readCachedAdmin() {
  if (!getAdminToken()) return null;
  try {
    const raw = localStorage.getItem(ADMIN_PROFILE_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedAdmin(user) {
  try {
    if (user) {
      localStorage.setItem(ADMIN_PROFILE_CACHE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(ADMIN_PROFILE_CACHE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedAdmin());
  const [checking, setChecking] = useState(() => Boolean(getAdminToken()) && !readCachedAdmin());

  const fetchMe = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      writeCachedAdmin(null);
      setUser(null);
      setChecking(false);
      return;
    }
    try {
      const me = await cachedApiRequest('/api/admin/me', { ttlMs: 30000 });
      setUser(me);
      writeCachedAdmin(me);
    } catch {
      setAdminToken('');
      writeCachedAdmin(null);
      invalidateApiCache('/api/admin');
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (email, password) => {
    const data = await apiRequest('/api/admin/login', {
      method: 'POST',
      body: { email, password },
      token: '',
    });
    invalidateApiCache('/api/admin');
    setAdminToken(data.token);
    writeCachedAdmin(data.user);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/admin/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAdminToken('');
    writeCachedAdmin(null);
    invalidateApiCache('/api/admin');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, checking, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
