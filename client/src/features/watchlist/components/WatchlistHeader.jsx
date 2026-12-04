import React from 'react';

export function WatchlistHeader({
  totalCount = 0,
  positiveCount = 0,
  negativeCount = 0,
  nearEntryCount = 0
}) {
  const posPct = totalCount > 0 ? Math.round((positiveCount / totalCount) * 100) : 0;
  const negPct = totalCount > 0 ? Math.round((negativeCount / totalCount) * 100) : 0;

  return (
    <section className="rounded-[22px] bg-gradient-to-br from-[#181110] via-[#271a17] to-[#4a251a] p-5 sm:p-7 text-[#faf6f0] shadow-[0_14px_34px_rgba(24,17,16,0.14)]">
      {/* Top row: Title + Subtitle (left) & Total Tracked Stocks (right) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[30px] font-light tracking-[-0.02em] text-[#faf6f0] leading-tight">
            My Watchlist
          </h1>
          <p className="mt-1.5 text-[13.5px] font-normal text-[#faf6f0]/65">
            Your stocks. Your signals. Your next opportunities.
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <div className="text-[10px] uppercase tracking-[0.09em] text-[#faf6f0]/55">
            Tracking
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 sm:justify-end">
            <span className="ds-num text-[32px] sm:text-[38px] font-light tracking-[-0.03em] leading-none text-[#faf6f0]">
              {totalCount}
            </span>
            <span className="text-[12px] font-normal text-[#faf6f0]/55">
              {totalCount === 1 ? 'stock' : 'stocks'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom row: 3 compact inline metrics + sleek sentiment distribution bar */}
      <div className="mt-5 pt-4 border-t border-white/10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center">
          <div className="pr-4 sm:pr-6">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
              Positive Today
            </div>
            <div className="ds-num mt-0.5 text-[17px] sm:text-[19px] font-light text-[#6bc49c]">
              {positiveCount}
            </div>
          </div>

          <div className="border-l border-white/12 px-4 sm:px-6">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
              Negative Today
            </div>
            <div className="ds-num mt-0.5 text-[17px] sm:text-[19px] font-light text-[#e2857a]">
              {negativeCount}
            </div>
          </div>

          <div className="border-l border-white/12 pl-4 sm:pl-6">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
              Near Entry
            </div>
            <div className="ds-num mt-0.5 text-[17px] sm:text-[19px] font-light text-[#dfb06c]">
              {nearEntryCount}
            </div>
          </div>
        </div>

        {/* Sleek compact sentiment distribution bar (never full container width) */}
        <div className="flex flex-col gap-1.5 sm:items-end">
          <div className="flex items-center justify-between gap-3 w-36 sm:w-44 text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/50 ds-num">
            <span>{posPct}% Pos</span>
            <span>{negPct}% Neg</span>
          </div>
          <div
            className="flex h-[3px] w-36 sm:w-44 overflow-hidden rounded-full bg-white/10"
            aria-label={`Sentiment distribution: ${posPct}% positive, ${negPct}% negative`}
          >
            {posPct > 0 && (
              <div
                className="h-full bg-[#6bc49c]/85 transition-all duration-300"
                style={{ width: `${posPct}%` }}
              />
            )}
            {negPct > 0 && (
              <div
                className="h-full bg-[#e2857a]/85 transition-all duration-300"
                style={{ width: `${negPct}%` }}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
