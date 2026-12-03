/**
 * formatters.js — Shared Apple HIG & Financial Terminal Formatted Numbers
 */

export function fmt(v, dec = 2) {
  if (v == null || isNaN(v)) return '—';
  return Number(v).toFixed(dec);
}

/**
 * Formats price with standard 2 decimal places and locale comma grouping.
 * e.g. 1,258.00 or 1,258.00 INR
 */
export function fmtPrice(v, withCurrency = false) {
  if (v == null || isNaN(v)) return '—';
  const formatted = Number(v).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return withCurrency ? `${formatted} INR` : formatted;
}

/**
 * Formats Market Cap into authentic financial terminal notation:
 * e.g. 17.02 T, 11.43 T, 444.65 B, 25.00 B (clean tabular values without redundant INR per row)
 */
export function fmtMktCap(v, withCurrency = false) {
  if (v == null || isNaN(v) || v <= 0) return '—';
  let num = Number(v);

  // If num is less than 1e6, it is stored in Crores (e.g. 180000 Cr or 4500 Cr)
  // Convert Crores to raw INR: 1 Cr = 1e7 INR
  if (num < 1e6) {
    num = num * 1e7;
  }

  const suffix = withCurrency ? ' INR' : '';

  if (num >= 1e12) {
    return `${(num / 1e12).toFixed(2)} T${suffix}`;
  }
  if (num >= 1e9) {
    return `${(num / 1e9).toFixed(2)} B${suffix}`;
  }
  if (num >= 1e6) {
    return `${(num / 1e6).toFixed(2)} M${suffix}`;
  }
  if (num >= 1e3) {
    return `${(num / 1e3).toFixed(2)} K${suffix}`;
  }
  return `${num.toLocaleString('en-IN')}${suffix}`;
}

export function fmtMktCapCr(v) {
  return fmtMktCap(v, false);
}

/**
 * Formats Volume into financial units: e.g. 774.79 K, 8.78 M, 31.41 M, 1.25 B
 */
export function fmtVol(v) {
  if (v == null || isNaN(v) || v <= 0) return '—';
  const num = Number(v);
  if (num >= 1e9) {
    return `${(num / 1e9).toFixed(2)} B`;
  }
  if (num >= 1e6) {
    return `${(num / 1e6).toFixed(2)} M`;
  }
  if (num >= 1e3) {
    return `${(num / 1e3).toFixed(2)} K`;
  }
  return num.toLocaleString('en-IN');
}

/**
 * Formats Percentage with explicit sign: e.g. +2.08%, -1.33%
 */
export function fmtPercent(v, dec = 2) {
  if (v == null || isNaN(v)) return '—';
  const num = Number(v);
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(dec)}%`;
}

/**
 * Formats Ratios (P/E, Rel Vol, RSI) to 2 decimals
 */
export function fmtRatio(v, dec = 2) {
  if (v == null || isNaN(v) || v === 0) return '—';
  return Number(v).toFixed(dec);
}

export function formatISTDate(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '—';

  const timeStr = d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).toUpperCase();

  const now = new Date();
  const istFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const isToday = istFmt.format(d) === istFmt.format(now);
  const isYest = istFmt.format(d) === istFmt.format(new Date(now.getTime() - 86400000));

  if (isToday) return `Today, ${timeStr} IST`;
  if (isYest) return `Yesterday, ${timeStr} IST`;
  return `${d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })}, ${timeStr} IST`;
}

export function cleanSector(sec) {
  if (!sec || sec === 'Unknown') return 'Other Sectors';
  return sec
    .replace(/^NIFTY\s+/i, '')
    .replace(/\s+INDEX$/i, '')
    .replace(/_/g, ' ')
    .trim();
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats date into readable financial chart label:
 * e.g. '2 Jun', '18 Dec', '2 Jan 26', '6 Feb'
 */
export function fmtChartDate(dateInput, showYear = false) {
  if (!dateInput) return '';
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const parts = dateInput.split('-');
    const y = parts[0];
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const month = MONTH_NAMES[m] || parts[1];
    const yr = y.slice(2);
    return showYear ? `${d} ${month} ${yr}` : `${d} ${month}`;
  }
  const dt = new Date(dateInput);
  if (isNaN(dt.getTime())) return String(dateInput);
  const day = dt.getDate();
  const month = MONTH_NAMES[dt.getMonth()];
  const yr = String(dt.getFullYear()).slice(2);
  return showYear ? `${day} ${month} ${yr}` : `${day} ${month}`;
}

