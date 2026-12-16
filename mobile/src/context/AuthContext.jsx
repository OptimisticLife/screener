import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { api, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [loadingStocks, setLoadingStocks] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  const loadStocks = useCallback(async () => {
    setLoadingStocks(true);
    try {
      const res = await api.getStocks();
      setStocks(Array.isArray(res?.stocks) ? res.stocks : Array.isArray(res) ? res : []);
    } catch {
      // keep existing stocks on transient error
    } finally {
      setLoadingStocks(false);
    }
  }, []);

  const restoreSession = useCallback(async () => {
    try {
      const token = await getStoredToken();
      if (token) {
        const me = await api.getMe();
        setUser(me.user || me);
      }
    } catch {
      await setStoredToken(null);
      setUser(null);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    restoreSession();
    loadStocks();
  }, [restoreSession, loadStocks]);

  const authenticateWithBiometrics = useCallback(async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) return true;
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock BreezyTrade',
        fallbackLabel: 'Use Passcode'
      });
      return result.success;
    } catch {
      return true;
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.login(email, password);
    setUser(res.user);
    return res.user;
  };

  const verifyEmail = async (email, code) => {
    const res = await api.verifyEmail(email, code);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
  };

  const toggleWatchlist = async (stock) => {
    if (!user) throw new Error('Sign in to manage your watchlist.');
    const stockId = stock.stockId || `NSE:${stock.symbol}`;
    const res = await api.toggleBookmark(stockId);
    if (res.user) setUser(res.user);
    else if (Array.isArray(res.watchlist)) {
      setUser((prev) => (prev ? { ...prev, watchlist: res.watchlist } : prev));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        authReady,
        stocks,
        loadingStocks,
        refreshStocks: loadStocks,
        login,
        verifyEmail,
        logout,
        toggleWatchlist,
        authenticateWithBiometrics
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useApp() {
  return useContext(AuthContext);
}
