/**
 * watchlistStore.js — Local persistence & helpers for Watchlist lists, entry plans, notes, alerts, and history.
 */

export const LISTS_STORAGE_KEY = 'screener-watchlist-lists';
export const PLANS_STORAGE_KEY = 'screener-watchlist-plans';
export const HISTORY_STORAGE_KEY = 'screener-watchlist-history';

export const DEFAULT_LISTS = [
  { id: 'all', name: 'All Stocks', system: true, symbols: [] },
  { id: 'breakouts', name: 'Potential Breakouts', defaultGroup: true, symbols: [] },
  { id: 'dips', name: 'Dip Opportunities', defaultGroup: true, symbols: [] },
  { id: 'longterm', name: 'Long-term Candidates', defaultGroup: true, symbols: [] },
  { id: 'earnings', name: 'Earnings Watch', defaultGroup: true, symbols: [] }
];

export function loadWatchlistLists() {
  try {
    const raw = localStorage.getItem(LISTS_STORAGE_KEY);
    if (!raw) return DEFAULT_LISTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_LISTS;

    // Ensure 'all' system tab is always first
    const withoutAll = parsed.filter((l) => l && l.id && l.id !== 'all');
    return [DEFAULT_LISTS[0], ...withoutAll];
  } catch {
    return DEFAULT_LISTS;
  }
}

export function saveWatchlistLists(lists) {
  try {
    localStorage.setItem(LISTS_STORAGE_KEY, JSON.stringify(lists));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadWatchlistPlans() {
  try {
    const raw = localStorage.getItem(PLANS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveWatchlistPlans(plans) {
  try {
    localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadWatchlistHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendWatchlistHistory(entry) {
  const current = loadWatchlistHistory();
  const next = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      ...entry
    },
    ...current
  ].slice(0, 30);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function getEntryDistancePct(currentPrice, entryPrice) {
  const curr = Number(currentPrice);
  const entry = Number(entryPrice);
  if (!curr || !entry || entry <= 0) return null;
  return +(((curr - entry) / entry) * 100).toFixed(2);
}

export function getEntryStatus(currentPrice, plan) {
  const curr = Number(currentPrice);
  const entry = Number(plan?.entryPrice);
  if (!curr || !entry || entry <= 0) return null;

  const distPct = ((curr - entry) / entry) * 100;
  const condition = plan?.condition || 'below';

  if (condition === 'above') {
    if (curr >= entry) return { state: 'crossed', label: 'Above Planned Level', tone: 'bull', distPct: +distPct.toFixed(2) };
    if (Math.abs(distPct) <= 3) return { state: 'approaching', label: 'Approaching Entry', tone: 'accent', distPct: +distPct.toFixed(2) };
    return { state: 'waiting', label: 'Below Entry', tone: 'neutral', distPct: +distPct.toFixed(2) };
  }

  if (curr <= entry) {
    return { state: 'crossed', label: 'At / Below Entry', tone: 'bull', distPct: +distPct.toFixed(2) };
  }
  if (distPct <= 3) {
    return { state: 'approaching', label: 'Near Entry Zone', tone: 'accent', distPct: +distPct.toFixed(2) };
  }
  return { state: 'waiting', label: 'Above Entry', tone: 'neutral', distPct: +distPct.toFixed(2) };
}
