import React from 'react';
import { MetricCard } from './MetricCard.jsx';
import { fmtPrice } from '../../../utils/formatters.js';

export function CapitalAllocation({ cashPlan = {}, onSelectHolding, onOpenFreshStock }) {
  const {
    availableCapital = 0,
    capitalDeployed = 0,
    capitalReserved = 0,
    unallocatedReserve = 0,
    averagingAllocations = [],
    freshOpportunities = []
  } = cashPlan;

  const total = Math.max(1, availableCapital);
  const deployPct = Math.round((capitalDeployed / total) * 100);
  const reservedPct = Math.round((capitalReserved / total) * 100);
  const bufferPct = Math.max(0, 100 - deployPct - reservedPct);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-normal text-ink">Available Investment Capital</h2>
          <span className="ds-num text-[13px] text-accent">₹{fmtPrice(availableCapital)}</span>
        </div>

        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F7F5F0]">
          <div className="bg-accent" style={{ width: `${deployPct}%` }} title={`Suggested: ₹${fmtPrice(capitalDeployed)}`} />
          <div className="bg-bull/65" style={{ width: `${reservedPct}%` }} title={`Reserved: ₹${fmtPrice(capitalReserved)}`} />
          <div className="bg-[#ECEAE5]" style={{ width: `${bufferPct}%` }} title={`Buffer: ₹${fmtPrice(unallocatedReserve)}`} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricCard label="Available Capital" value={`₹${fmtPrice(availableCapital)}`} />
          <MetricCard label="Suggested Deploy" value={`₹${fmtPrice(capitalDeployed)}`} tone="accent" />
          <MetricCard label="Reserved for Dips" value={`₹${fmtPrice(capitalReserved)}`} />
          <MetricCard label="Unallocated Buffer" value={`₹${fmtPrice(unallocatedReserve)}`} tone="bull" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 space-y-3">
          <div className="text-[11px] uppercase tracking-[0.06em] text-[#858585]">
            Qualifying Averaging Allocations
          </div>
          {averagingAllocations.length === 0 ? (
            <div className="py-4 text-[12.5px] text-[#858585]">
              No holdings currently satisfy strict averaging criteria. Hold cash in reserve.
            </div>
          ) : (
            <div className="divide-y divide-[#ECEAE5]">
              {averagingAllocations.map((a) => (
                <button
                  key={a.symbol}
                  type="button"
                  onClick={() => onSelectHolding(a.symbol)}
                  className="flex w-full items-center justify-between py-2.5 text-left hover:bg-[#F7F5F0]/60 px-2 -mx-2 rounded-lg cursor-pointer"
                >
                  <div>
                    <div className="text-[13.5px] text-ink">{a.symbol}</div>
                    <div className="ds-num text-[11.5px] text-[#858585]">
                      +{a.addQty} sh @ ₹{fmtPrice(a.price)} → Avg ₹{fmtPrice(a.newAvg)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="ds-num text-[13px] text-accent">₹{fmtPrice(a.addCost)}</div>
                    <div className="ds-num text-[11px] text-bull">{a.conviction}/10</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 space-y-3">
          <div className="text-[11px] uppercase tracking-[0.06em] text-[#858585]">
            Fresh High-Conviction Ideas
          </div>
          {freshOpportunities.length === 0 ? (
            <div className="py-4 text-[12.5px] text-[#858585]">
              No fresh setups ≥ 7.0 conviction outside current holdings.
            </div>
          ) : (
            <div className="divide-y divide-[#ECEAE5]">
              {freshOpportunities.map((f) => (
                <button
                  key={f.symbol}
                  type="button"
                  onClick={() => onOpenFreshStock(f.symbol)}
                  className="flex w-full items-center justify-between py-2.5 text-left hover:bg-[#F7F5F0]/60 px-2 -mx-2 rounded-lg cursor-pointer"
                >
                  <div>
                    <div className="text-[13.5px] text-ink">{f.symbol}</div>
                    <div className="text-[11.5px] text-[#858585] truncate max-w-[180px]">{f.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="ds-num text-[13px] text-ink">₹{fmtPrice(f.price)}</div>
                    <div className="ds-num text-[11px] text-bull">
                      {f.conviction}/10 · +{f.targetPct}% ({f.estimatedDaysRange})
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
