import React from 'react';
import Svg, { Polyline } from 'react-native-svg';
import { COLORS } from '../theme/tokens';

export function Sparkline({ data = [], positive = true, width = 72, height = 28 }) {
  if (!Array.isArray(data) || data.length < 2) return null;

  const nums = data.map((d) => (typeof d === 'number' ? d : Number(d?.c ?? d?.close ?? 0)));
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const pad = 2;

  const points = nums
    .map((v, i) => {
      const x = (i / (nums.length - 1)) * (width - pad * 2) + pad;
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <Svg width={width} height={height}>
      <Polyline
        points={points}
        fill="none"
        stroke={positive ? COLORS.bull : COLORS.bear}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
