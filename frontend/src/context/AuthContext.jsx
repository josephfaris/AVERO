import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getAdminToken, setAdminToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setUser(null);
      setChecking(false);
      return;
    }
    try {
      const me = await apiRequest('/api/admin/me', { token });
      setUser(me);
    } catch {
      setAdminToken('');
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
    setAdminToken(data.token);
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
