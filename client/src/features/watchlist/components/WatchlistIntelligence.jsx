import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';

const DOT_TONES = {
  bull: 'bg-bull',
  bear: 'bg-bear',
  warn: 'bg-[#b47218]',
  accent: 'bg-accent',
  neutral: 'bg-ink-muted'
};

export function WatchlistIntelligence({ observations = [], onSelectStock }) {
  return (
    <Card>
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-3.5">
        <div>
          <CardTitle>What needs your attention?</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Real-time technical, entry, volume, and news signals across your saved stocks
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {observations.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-ink-secondary">
            No urgent threshold or setup developments right now. Configure planned entry levels or alerts to monitor specific price triggers.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {observations.map((obs) => (
              <button
                key={obs.id}
                type="button"
                onClick={() => obs.stock && onSelectStock(obs.stock)}
                className="w-full flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-xl text-left hover:bg-subtle/45 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                      DOT_TONES[obs.tone] || DOT_TONES.neutral
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="ds-num text-[13px] text-ink">{obs.symbol}</span>
                      <span className="text-[12.5px] text-ink-secondary truncate max-w-[180px] sm:max-w-none">
                        {obs.name}
                      </span>
                      <span className="text-[12.5px] text-ink">· {obs.title}</span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-ink-secondary line-clamp-1">
                      {obs.explanation}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge tone={obs.tone === 'warn' ? 'accent' : obs.tone} className="ds-num">
                    {obs.metricLabel}
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-ink-muted hidden sm:block" />
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
