import React, { useMemo, useState } from 'react';
import { BookmarkCheck } from 'lucide-react';
import { Button } from '../../../components/ui/button.jsx';
import { fmtPrice } from '../../../utils/formatters.js';

export function AveragingSimulator({ holding, cashBalance = 65000, onSavePlan }) {
  const [simAmount, setSimAmount] = useState(15000);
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

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15px] font-normal text-ink">Recovery &amp; Averaging Simulator</h3>
        <span className="text-[11.5px] text-[#858585]">Advisory only · never auto-executes</span>
      </div>

      {holding.averaging?.warning && (
        <div className="rounded-xl border border-[#C75C56]/30 bg-[#fdf5f5] px-3.5 py-2.5 text-[12.5px] text-bear">
          {holding.averaging.warning}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {holding.averaging?.scenarios?.map((sc) => (
          <div key={sc.key} className="rounded-xl border border-[#ECEAE5] p-3.5 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-normal text-ink">{sc.label}</span>
                <span className="ds-num text-[12px] text-accent">₹{fmtPrice(sc.entryPrice)}</span>
              </div>
              <div className="ds-num mt-2 space-y-1 text-[12px] text-[#858585]">
                <div>Shares: <strong className="font-normal text-ink">+{sc.addQty}</strong></div>
                <div>Capital: <strong className="font-normal text-ink">₹{fmtPrice(sc.addCost)}</strong></div>
                <div>New Avg: <strong className="font-normal text-bull">₹{fmtPrice(sc.newAvgPrice)}</strong></div>
                <div>Break-Even: <strong className="font-normal text-ink">+{sc.upsideToBreakEven}%</strong></div>
              </div>
            </div>
            <button
              type="button"
              disabled={!sc.recommended || saving}
              onClick={() => handleSave(sc.label, sc.addQty, sc.entryPrice, sc.addCost, sc.newAvgPrice)}
              className="inline-flex items-center justify-center gap-1 rounded-full border border-accent/40 px-2.5 py-1.5 text-[11.5px] text-accent hover:bg-accent-soft/40 disabled:opacity-40 cursor-pointer"
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              <span>Save Plan</span>
            </button>
          </div>
        ))}
      </div>

      {/* Custom Interactive Simulator */}
      <div className="border-t border-[#ECEAE5] pt-4 space-y-2.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-[#858585]">Custom Simulation (Available: ₹{fmtPrice(cashBalance)})</span>
          <span className="ds-num text-accent">₹{fmtPrice(simAmount)}</span>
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
          <div className="ds-num flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-[#F7F5F0] px-3.5 py-2.5 text-[12px]">
            <span>Buy <strong>{sim.addQty}</strong> sh (₹{fmtPrice(sim.addCost)})</span>
            <span>New Avg: <strong>₹{fmtPrice(sim.newAvg)}</strong> (+{sim.newBePct}% to break even)</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={sim.addQty <= 0 || saving}
              onClick={() => handleSave('Custom', sim.addQty, holding.currentPrice, sim.addCost, sim.newAvg)}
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
