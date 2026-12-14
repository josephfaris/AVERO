import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getCustomerToken, setCustomerToken } from '../lib/api';

const CustomerAuthContext = createContext(null);
const PROFILE_CACHE_KEY = 'warmnest_customer_profile_v1';

function readCachedProfile() {
  try {
    if (!getCustomerToken()) return null;
    const raw = localStorage.getItem(PROFILE_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedProfile(user) {
  try {
    if (user) {
      localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(PROFILE_CACHE_KEY);
    }
  } catch {
    // ignore
  }
}

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => readCachedProfile());
  const [checking, setChecking] = useState(() => Boolean(getCustomerToken()) && !readCachedProfile());

  const refreshCustomer = useCallback(async () => {
    const token = getCustomerToken();
    if (!token) {
      writeCachedProfile(null);
      setCustomer(null);
      setChecking(false);
      return null;
    }
    try {
      const me = await apiRequest('/api/auth/me', { token });
      setCustomer(me);
      writeCachedProfile(me);
      return me;
    } catch {
      setCustomerToken('');
      writeCachedProfile(null);
      setCustomer(null);
      return null;
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    refreshCustomer();
  }, [refreshCustomer]);

  const login = async (email, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      token: '',
    });
    setCustomerToken(data.token);
    setCustomer(data.user);
    writeCachedProfile(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: payload,
      token: '',
    });
    setCustomerToken(data.token);
    setCustomer(data.user);
    writeCachedProfile(data.user);
    return data.user;
  };

  const loginWithGoogle = async (credential, mode = 'login') => {
    const data = await apiRequest('/api/auth/google', {
      method: 'POST',
      body: { credential, mode },
      token: '',
    });
    setCustomerToken(data.token);
    setCustomer(data.user);
    writeCachedProfile(data.user);
    return data;
  };

  const updateProfile = async (payload) => {
    const data = await apiRequest('/api/auth/profile', {
      method: 'PUT',
      body: payload,
    });
    setCustomer(data.user);
    writeCachedProfile(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setCustomerToken('');
    writeCachedProfile(null);
    setCustomer(null);
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        checking,
        login,
        register,
        loginWithGoogle,
        logout,
        updateProfile,
        refreshCustomer,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  return ctx;
}
