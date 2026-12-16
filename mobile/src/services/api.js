import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'breezytrade_jwt';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://screener-6nwf.onrender.com';

export async function getStoredToken() {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token) {
  try {
    if (token) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors in restricted environments
  }
}

async function request(path, options = {}) {
  const token = await getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    'x-client-platform': 'mobile',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Screener & Stock Data
  getStocks: () => request('/api/stocks'),
  getStockCandles: (symbol, range = '1Y') =>
    request(`/api/stocks/${encodeURIComponent(symbol)}/candles?range=${encodeURIComponent(range)}`),
  getMarketNews: () => request('/api/news/market'),

  // Auth
  getMe: () => request('/api/auth/me'),
  login: async (email, password) => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res.token) await setStoredToken(res.token);
    return res;
  },
  register: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  verifyEmail: async (email, code) => {
    const res = await request('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, code })
    });
    if (res.token) await setStoredToken(res.token);
    return res;
  },
  logout: async () => {
    await setStoredToken(null);
    return request('/api/auth/logout', { method: 'POST' }).catch(() => ({}));
  },

  // Watchlist & Predictions
  toggleBookmark: (stockId) =>
    request('/api/watchlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ stockId })
    }),
  getWatchlistPredictions: () => request('/api/watchlist/predictions'),
  runWatchlistPredictions: () =>
    request('/api/watchlist/predictions/run', { method: 'POST' }),

  // Portfolio
  getPortfolio: () => request('/api/portfolio'),
  refreshPortfolio: () => request('/api/portfolio/refresh', { method: 'POST' }),
  importHoldings: (holdings) =>
    request('/api/portfolio/import', {
      method: 'POST',
      body: JSON.stringify({ holdings })
    })
};
