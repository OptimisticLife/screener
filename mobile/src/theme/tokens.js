export const COLORS = {
  canvas: '#F7F5F0',
  surface: '#FFFFFF',
  subtle: '#EDE7DE',
  softBg: '#F6F3EE',
  accent: '#8F4A32',
  accentSoft: '#F2E5DF',
  bull: '#2E7D5B',
  bullSoft: '#EAF4EF',
  bear: '#C44536',
  bearSoft: '#FDF1F0',
  warn: '#B46924',
  warnSoft: '#FDF5EC',
  ink: '#181110',
  inkSecondary: '#6F635B',
  inkMuted: '#9A8E86',
  border: 'rgba(24, 17, 16, 0.08)'
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24
};

export function fmt(val, digits = 2) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(digits);
}

export function fmtPrice(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
