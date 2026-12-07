import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { fmtPrice } from '../../../utils/formatters.js';

export function CapitalDeploymentPlanner({ cashPlan = {}, onSelectSymbol, onOpenFreshStock }) {
  const {
    availableCapital = 65000,
    capitalDeployed = 0,
    capitalReserved = 0,
    unallocatedReserve = 0,
    averagingAllocations = [],
    freshOpportunities = []
  } = cashPlan;

  return (
    <Card>
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Available Investment Capital</CardTitle>
          <p className="mt-1 text-[12.5px] text-ink-secondary">
            Evidence-based ₹{fmtPrice(availableCapital)} deployment plan (advisory only — never auto-executes)
          </p>
        </div>
        <Badge tone="accent">₹{fmtPrice(availableCapital)}</Badge>
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-subtle/40 p-3">
            <div className="text-[11px] text-ink-muted">Available Capital</div>
            <div className="ds-num mt-0.5 text-[16px] text-ink">₹{fmtPrice(availableCapital)}</div>
          </div>
          <div className="rounded-xl bg-subtle/40 p-3">
            <div className="text-[11px] text-ink-muted">Suggested Deploy</div>
            <div className="ds-num mt-0.5 text-[16px] text-accent">₹{fmtPrice(capitalDeployed)}</div>
          </div>
          <div className="rounded-xl bg-subtle/40 p-3">
            <div className="text-[11px] text-ink-muted">Reserved for Dips</div>
            <div className="ds-num mt-0.5 text-[16px] text-ink">₹{fmtPrice(capitalReserved)}</div>
          </div>
          <div className="rounded-xl bg-subtle/40 p-3">
            <div className="text-[11px] text-ink-muted">Unallocated Buffer</div>
            <div className="ds-num mt-0.5 text-[16px] text-bull">₹{fmtPrice(unallocatedReserve)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Potential Averaging Allocations */}
          <div>
            <div className="mb-2 text-[11px] uppercase tracking-[0.05em] text-ink-muted">
              Suggested Averaging Allocations
            </div>
            {averagingAllocations.length === 0 ? (
              <div className="rounded-xl bg-subtle/35 p-3 text-[12.5px] text-ink-secondary">
                No holdings currently meet strict averaging gates. Keep capital in reserve.
              </div>
            ) : (
              <div className="divide-y divide-[rgba(24,17,16,0.06)]">
                {averagingAllocations.map((a) => (
                  <button
                    key={a.symbol}
                    type="button"
                    onClick={() => onSelectSymbol(a.symbol)}
                    className="flex w-full items-center justify-between py-2.5 text-left hover:bg-subtle/30 px-2 -mx-2 rounded-lg cursor-pointer"
                  >
                    <div>
                      <div className="text-[13.5px] font-normal text-ink">{a.symbol}</div>
                      <div className="ds-num text-[11.5px] text-ink-secondary">
                        +{a.addQty} sh @ ₹{fmtPrice(a.price)} → Avg ₹{fmtPrice(a.newAvg)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="ds-num text-[13px] text-accent">₹{fmtPrice(a.addCost)}</div>
                      <div className="ds-num text-[11px] text-bull">Conviction {a.conviction}/10</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Fresh Opportunities Outside Holdings */}
          <div>
            <div className="mb-2 text-[11px] uppercase tracking-[0.05em] text-ink-muted">
              Fresh High-Conviction Ideas (Outside Holdings)
            </div>
            {freshOpportunities.length === 0 ? (
              <div className="rounded-xl bg-subtle/35 p-3 text-[12.5px] text-ink-secondary">
                No fresh setups ≥ 7.0 conviction outside your holdings today.
              </div>
            ) : (
              <div className="divide-y divide-[rgba(24,17,16,0.06)]">
                {freshOpportunities.map((f) => (
                  <button
                    key={f.symbol}
                    type="button"
                    onClick={() => onOpenFreshStock(f.symbol)}
                    className="flex w-full items-center justify-between py-2.5 text-left hover:bg-subtle/30 px-2 -mx-2 rounded-lg cursor-pointer"
                  >
                    <div>
                      <div className="text-[13.5px] font-normal text-ink">{f.symbol}</div>
                      <div className="text-[11.5px] text-ink-secondary truncate max-w-[180px]">{f.name}</div>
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
      </CardContent>
    </Card>
  );
}
