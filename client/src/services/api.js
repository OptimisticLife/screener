/**
 * api.js — Centralized HTTP API client for stock screener backend
 */

export async function fetchStocks() {
  const res = await fetch('/api/stocks');
  if (!res.ok) throw new Error(`Failed to load stocks: ${res.statusText}`);
  return await res.json();
}

export async function fetchLastUpdated() {
  const res = await fetch('/api/last-updated');
  if (!res.ok) throw new Error('Failed to fetch last updated timestamp');
  return await res.json();
}

export async function fetchCandles(symbol) {
  const sym = symbol.toUpperCase().replace(/\.NS$/, '');
  const res = await fetch(`/api/stocks/${sym}/candles`);
  if (!res.ok) throw new Error(`Failed to load candles for ${sym}`);
  return await res.json();
}

export async function fetchHistory(symbol, range = '2y') {
  const sym = symbol.toUpperCase().replace(/\.NS$/, '');
  const res = await fetch(`/api/stocks/${sym}/history?range=${range}`);
  if (!res.ok) throw new Error(`Failed to load history for ${sym}`);
  return await res.json();
}

export async function fetchStockNews(symbol) {
  const sym = symbol.toUpperCase().replace(/\.NS$/, '');
  const res = await fetch(`/api/stocks/${sym}/news`);
  if (!res.ok) throw new Error(`Failed to load news for ${sym}`);
  return await res.json();
}

export async function fetchStockDetails(symbol) {
  const sym = symbol.toUpperCase().replace(/\.NS$/, '');
  const res = await fetch(`/api/stocks/${sym}/details`);
  if (!res.ok) throw new Error(`Failed to load details for ${sym}`);
  return await res.json();
}

export async function fetchStockAnalytics(symbol) {
  const sym = symbol.toUpperCase().replace(/\.NS$/, '');
  const res = await fetch(`/api/stocks/${sym}/analytics`);
  if (!res.ok) throw new Error(`Failed to load analytics for ${sym}`);
  return await res.json();
}

export async function fetchIndexOverview(indexId = 'NIFTY_500', period = '1D') {
  const res = await fetch(`/api/indices/${encodeURIComponent(indexId)}?period=${encodeURIComponent(period)}`);
  if (!res.ok) throw new Error(`Failed to load index ${indexId}`);
  return await res.json();
}

export async function fetchMarketNews() {
  const res = await fetch('/api/market-news');
  if (!res.ok) throw new Error('Failed to load market news');
  return await res.json();
}

export async function triggerRefreshAPI(mode = 'full') {
  const res = await fetch('/api/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to trigger refresh');
  }
  return data;
}

export async function cancelRefreshAPI() {
  const res = await fetch('/api/refresh/cancel', {
    method: 'POST'
  });
  return await res.json();
}

export async function getRefreshStatusAPI() {
  const res = await fetch('/api/refresh/status');
  if (!res.ok) throw new Error('Failed to get refresh status');
  return await res.json();
}

export async function fetchPortfolioAPI() {
  const res = await fetch('/api/portfolio', { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to load portfolio');
  return data;
}

export async function refreshPortfolioAPI() {
  const res = await fetch('/api/portfolio/refresh', {
    method: 'POST',
    credentials: 'include'
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to sync portfolio');
  return data;
}

export async function upsertHoldingAPI(holding) {
  const res = await fetch('/api/portfolio/holdings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(holding)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to save holding');
  return data;
}

export async function deleteHoldingAPI(symbol) {
  const res = await fetch(`/api/portfolio/holdings/${encodeURIComponent(symbol)}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to remove holding');
  return data;
}

export async function updateCashBalanceAPI(cashBalance) {
  const res = await fetch('/api/portfolio/cash', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ cashBalance })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to update cash balance');
  return data;
}

export async function importHoldingsAPI(holdings) {
  const res = await fetch('/api/portfolio/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ holdings })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to import holdings');
  return data;
}

export async function savePortfolioPlanAPI(plan) {
  const res = await fetch('/api/portfolio/plans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(plan)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to save plan');
  return data;
}

export async function fetchWatchlistPredictionsAPI() {
  const res = await fetch('/api/predictions/watchlist', { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to load predictions');
  return data;
}

export async function runWatchlistPredictionsAPI() {
  const res = await fetch('/api/predictions/watchlist/run', {
    method: 'POST',
    credentials: 'include'
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to run predictions');
  return data;
}
