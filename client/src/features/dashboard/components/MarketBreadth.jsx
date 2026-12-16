import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { getMarketBreadth } from '../utils/intelligence.js';

export function MarketBreadth({ stocks = [], indexLabel = 'NIFTY 500' }) {
  const breadth = useMemo(() => getMarketBreadth(stocks, '1D'), [stocks]);

  return (
    <Card className="relative h-full overflow-hidden flex flex-col">
      {/* Full-bleed Brand Pattern & Watermark Layer (Reference Mist-Fade Style) */}
      <div className="pointer-events-none absolute inset-0 z-0">
        {/* Warm Terracotta / Linen atmospheric base */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#faf6f0] via-[#f3e4d8] to-[#dfbcae]" />

        {/* Repeating BreezyTrade Logo Pattern */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full opacity-[0.14]"
        >
          <defs>
            <pattern
              id="breadth-brand-pattern"
              width="52"
              height="52"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-14)"
            >
              <path
                d="M11 27C16 17 25.4 10.4 39.4 9C37.8 18.4 32.2 25.2 22.2 27H11Z"
                fill="#8f4a32"
              />
              <path
                d="M10 35C16.6 30.6 23.8 29.6 34 30.4C30.2 36.2 23.4 39.2 13.4 39L10 35Z"
                fill="#8f4a32"
                opacity="0.55"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#breadth-brand-pattern)" />
        </svg>

        {/* Large Sculpted Brand Watermark in Bottom-Right */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="absolute -bottom-6 -right-6 h-48 w-48 text-[#8f4a32] opacity-[0.16]"
        >
          <path
            d="M5 13.5C7.5 8.5 12.2 5.2 19.2 4.5C18.4 9.2 15.6 12.6 10.6 13.5H5Z"
            fill="currentColor"
          />
          <path
            d="M4.5 17.5C7.8 15.3 11.4 14.8 16.5 15.2C14.6 18.1 11.2 19.6 6.2 19.5L4.5 17.5Z"
            fill="currentColor"
            opacity="0.55"
          />
        </svg>

        {/* Dreamy Mist Fade: solid surface at top-left, fading seamlessly into pattern at bottom-right */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(175deg, var(--surface, #ffffff) 0%, rgba(255,255,255,0.96) 44%, rgba(255,255,255,0.58) 72%, rgba(255,255,255,0.12) 100%)'
          }}
        />
      </div>

      <CardHeader className="relative z-10 border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Market Breadth</CardTitle>
          <p className="mt-1 text-[13px] font-normal text-ink-secondary">
            1D advance-decline distribution across {indexLabel}
          </p>
        </div>
      </CardHeader>

      <CardContent className="relative z-10 pt-6 flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-subtle">
            <div className="bg-bull/85 transition-all duration-500" style={{ width: `${breadth.advPct}%` }} title={`Advancing: ${breadth.advancing}`} />
            <div className="bg-ink-muted/35 transition-all duration-500" style={{ width: `${breadth.uncPct}%` }} title={`Unchanged: ${breadth.unchanged}`} />
            <div className="bg-bear/85 transition-all duration-500" style={{ width: `${breadth.decPct}%` }} title={`Declining: ${breadth.declining}`} />
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div>
              <div className="text-[11px] font-normal uppercase tracking-[0.04em] text-ink-muted">Advancing</div>
              <div className="ds-num mt-1.5 text-[24px] sm:text-[28px] font-light tracking-tight text-bull">
                {breadth.advancing}
              </div>
              <div className="ds-num mt-0.5 text-[13px] font-normal text-ink-secondary">{breadth.advPct}%</div>
            </div>

            <div>
              <div className="text-[11px] font-normal uppercase tracking-[0.04em] text-ink-muted">Declining</div>
              <div className="ds-num mt-1.5 text-[24px] sm:text-[28px] font-light tracking-tight text-bear">
                {breadth.declining}
              </div>
              <div className="ds-num mt-0.5 text-[13px] font-normal text-ink-secondary">{breadth.decPct}%</div>
            </div>

            <div>
              <div className="text-[11px] font-normal uppercase tracking-[0.04em] text-ink-muted">Unchanged</div>
              <div className="ds-num mt-1.5 text-[24px] sm:text-[28px] font-light tracking-tight text-ink">
                {breadth.unchanged}
              </div>
              <div className="ds-num mt-0.5 text-[13px] font-normal text-ink-secondary">{breadth.uncPct}%</div>
            </div>
          </div>
        </div>

        {/* Subtle bottom-left brand signature */}
        <div className="flex items-center justify-between pt-4 text-[11.5px] text-ink-muted">
          <span>BreezyTrade · {indexLabel}</span>
          <span className="ds-num">{breadth.advancing + breadth.declining + breadth.unchanged} tracked</span>
        </div>
      </CardContent>
    </Card>
  );
}
