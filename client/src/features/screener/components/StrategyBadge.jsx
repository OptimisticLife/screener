import React from 'react';

export function StrategyBadge({ setup }) {
  if (!setup) return null;

  let badgeClass = 'badge-range';
  let label = setup.badge || setup.title || 'Swing';

  if (setup.type === 'breakout') {
    badgeClass = 'badge-breakout';
  } else if (setup.type === 'reversal') {
    badgeClass = 'badge-reversal';
  }

  return (
    <span className={`strategy-badge ${badgeClass}`}>
      {label}
    </span>
  );
}

export default StrategyBadge;
