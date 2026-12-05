import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState({
    googleClientId: null,
    emailConfigured: false,
    allowedDomains: ['gmail.com', 'outlook.com', 'hotmail.com', 'live.com']
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshMe = useCallback(async () => {
    try {
      const data = await apiJson('/api/auth/me', { method: 'GET' });
      setUser(data.user || null);
      return data.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    apiJson('/api/auth/config', { method: 'GET' })
      .then((cfg) => setAuthConfig(cfg))
      .catch(() => {});
    refreshMe();
  }, [refreshMe]);

  const register = useCallback((payload) => {
    return apiJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }, []);

  const verifyEmail = useCallback(async (email, code) => {
    const data = await apiJson('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, code })
    });
    setUser(data.user || null);
    setAuthModalOpen(false);
    return data.user;
  }, []);

  const resendCode = useCallback((email, purpose = 'register') => {
    return apiJson('/api/auth/resend-code', {
      method: 'POST',
      body: JSON.stringify({ email, purpose })
    });
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await apiJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setUser(data.user || null);
    setAuthModalOpen(false);
    return data.user;
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const data = await apiJson('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential })
    });
    setUser(data.user || null);
    setAuthModalOpen(false);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await apiJson('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const data = await apiJson('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    setUser(data.user || null);
    return data.user;
  }, []);

  const requestPasswordCode = useCallback((payload) => {
    return apiJson('/api/auth/password/request-code', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }, []);

  const confirmPasswordChange = useCallback(async (code) => {
    const data = await apiJson('/api/auth/password/confirm', {
      method: 'POST',
      body: JSON.stringify({ code })
    });
    if (data.user) setUser(data.user);
    return data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        authConfig,
        authModalOpen,
        setAuthModalOpen,
        register,
        verifyEmail,
        resendCode,
        login,
        googleLogin,
        logout,
        updateProfile,
        requestPasswordCode,
        confirmPasswordChange,
        refreshMe
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
