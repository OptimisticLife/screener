import React, { useMemo, useState } from 'react';
import { BookmarkCheck } from 'lucide-react';
import { Button } from '../../../components/ui/button.jsx';
import { fmtPrice } from '../../../utils/formatters.js';

export function AveragingSimulator({ holding, cashBalance = 65000, onSavePlan }) {
  const [simAmount, setSimAmount] = useState(15000);
  const [activeKey, setActiveKey] = useState('conservative');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const sim = useMemo(() => {
    if (!holding || holding.currentPrice <= 0) return null;
    const budget = Math.min(Number(simAmount || 0), Number(cashBalance || 65000));
    const addQty = Math.floor(budget / holding.currentPrice);
    if (addQty <= 0) {
      return { addQty: 0, addCost: 0, newAvg: holding.avgBuyPrice, newBePct: holding.breakEvenGainNeededPct };
    }
    const addCost = +(addQty * holding.currentPrice).toFixed(2);
    const newQty = holding.qty + addQty;
    const newAvg = +((holding.investedValue + addCost) / newQty).toFixed(2);
    const newBePct =
      newAvg > holding.currentPrice
        ? +(((newAvg - holding.currentPrice) / holding.currentPrice) * 100).toFixed(1)
        : 0;
    return { addQty, addCost, newAvg, newBePct };
  }, [holding, simAmount, cashBalance]);

  const handleSave = async (scenario, addQty, entryPrice, addCost, newAvgPrice) => {
    if (!onSavePlan || addQty <= 0) return;
    setSaving(true);
    setSavedMsg('');
    try {
      await onSavePlan({ symbol: holding.symbol, scenario, addQty, entryPrice, addCost, newAvgPrice });
      setSavedMsg(`Saved ${scenario} plan.`);
    } finally {
      setSaving(false);
    }
  };

  const scenarios = holding.averaging?.scenarios || [];
  const activeScenario = scenarios.find((sc) => sc.key === activeKey) || scenarios[0] || null;

  const renderScenarioCard = (sc) => (
    <div key={sc.key} className="rounded-xl border border-[#ECEAE5] p-4 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ECEAE5]/70">
          <span className="text-[13.5px] font-normal text-ink">{sc.label}</span>
          <span className="ds-num text-[13px] text-accent">Entry ₹{fmtPrice(sc.entryPrice)}</span>
        </div>
        <div className="ds-num mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 text-[12px]">
          <div>
            <div className="text-[#858585]">Shares</div>
            <div className="mt-0.5 text-[14px] text-ink">+{sc.addQty}</div>
          </div>
          <div>
            <div className="text-[#858585]">Capital</div>
            <div className="mt-0.5 text-[14px] text-ink">₹{fmtPrice(sc.addCost)}</div>
          </div>
          <div>
            <div className="text-[#858585]">New Avg</div>
            <div className="mt-0.5 text-[14px] text-bull">₹{fmtPrice(sc.newAvgPrice)}</div>
          </div>
          <div>
            <div className="text-[#858585]">Break-Even</div>
            <div className="mt-0.5 text-[14px] text-ink">+{sc.upsideToBreakEven}%</div>
          </div>
        </div>
      </div>
      <button
        type="button"
        disabled={!sc.recommended || saving}
        onClick={() => handleSave(sc.label, sc.addQty, sc.entryPrice, sc.addCost, sc.newAvgPrice)}
        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-accent/40 px-3 py-2 text-[12px] text-accent hover:bg-accent-soft/40 disabled:opacity-40 cursor-pointer"
      >
        <BookmarkCheck className="h-3.5 w-3.5" />
        <span>Save Plan</span>
      </button>
    </div>
  );

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-normal text-ink">Recovery &amp; Averaging Simulator</h3>
          <p className="mt-0.5 text-[11.5px] text-[#858585]">Advisory only · never auto-executes</p>
        </div>
      </div>

      {holding.averaging?.warning && (
        <div className="rounded-xl border border-[#C75C56]/30 bg-[#fdf5f5] px-3.5 py-2.5 text-[12.5px] text-bear">
          {holding.averaging.warning}
        </div>
      )}

      {scenarios.length > 0 && (
        <>
          {/* Mobile: segmented scenario switcher (eliminates 3 stacked tall cards) */}
          <div className="sm:hidden space-y-3.5">
            <div className="grid grid-cols-3 gap-1 rounded-full bg-[#F7F5F0] p-1 border border-[#ECEAE5]">
              {scenarios.map((sc) => (
                <button
                  key={sc.key}
                  type="button"
                  onClick={() => setActiveKey(sc.key)}
                  className={`rounded-full py-1.5 text-[12px] transition-colors cursor-pointer ${
                    (activeScenario?.key === sc.key)
                      ? 'bg-accent text-white'
                      : 'text-[#858585] hover:text-ink'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
            {activeScenario && renderScenarioCard(activeScenario)}
          </div>

          {/* Desktop: 3-column scenario grid */}
          <div className="hidden sm:grid sm:grid-cols-3 sm:gap-4">
            {scenarios.map(renderScenarioCard)}
          </div>
        </>
      )}

      {/* Custom Interactive Simulator */}
      <div className="border-t border-[#ECEAE5] pt-5 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-[#858585]">Custom Simulation (Available: ₹{fmtPrice(cashBalance)})</span>
          <span className="ds-num text-[13px] text-accent shrink-0">₹{fmtPrice(simAmount)}</span>
        </div>
        <input
          type="range"
          min="2000"
          max={Math.max(5000, Math.round(cashBalance || 65000))}
          step="1000"
          value={Math.min(simAmount, Math.max(5000, cashBalance || 65000))}
          onChange={(e) => setSimAmount(Number(e.target.value))}
          className="w-full accent-[#985B43] cursor-pointer"
        />
        {sim && (
          <div className="ds-num flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#F7F5F0] px-4 py-3 text-[12.5px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>Buy <span className="text-ink">{sim.addQty} sh</span> (₹{fmtPrice(sim.addCost)})</span>
              <span>New Avg <span className="text-bull">₹{fmtPrice(sim.newAvg)}</span> (+{sim.newBePct}%)</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={sim.addQty <= 0 || saving}
              onClick={() => handleSave('Custom', sim.addQty, holding.currentPrice, sim.addCost, sim.newAvg)}
              className="w-full sm:w-auto shrink-0"
            >
              Save
            </Button>
          </div>
        )}
        {savedMsg && <div className="text-[12px] text-bull">{savedMsg}</div>}
      </div>
    </div>
  );
}
