import React, { useMemo } from 'react';
import { ActionCard } from './ActionCard.jsx';

export function ActionCentre({ holdings = [], onSelectHolding, onViewAll }) {
  const topDecisions = useMemo(() => {
    const scorePriority = (h) => {
      if (h.signal === 'STRONG ACCUMULATION OPPORTUNITY') return 100 + h.conviction;
      if (h.signal === 'REVIEW EXIT STRATEGY' || h.signal === 'AVOID ADDING') return 90 + Math.abs(h.pnlPct);
      if (h.signal === 'ACCUMULATE IN STAGES') return 80 + h.conviction;
      if (h.signal === 'WAIT FOR BETTER ENTRY') return 70 + Math.abs(h.pnlPct);
      return h.conviction;
    };
    return holdings
      .slice()
      .sort((a, b) => scorePriority(b) - scorePriority(a))
      .slice(0, 3);
  }, [holdings]);

  if (topDecisions.length === 0) return null;

  return (
    <section aria-label="What Needs Attention" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-normal text-ink">What Needs Attention?</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-[12.5px] font-normal text-accent hover:underline cursor-pointer"
        >
          View all →
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {topDecisions.map((h) => (
          <ActionCard key={h.symbol} holding={h} onSelect={onSelectHolding} />
        ))}
      </div>
    </section>
  );
}
