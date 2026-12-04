import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent } from '../../../components/ui/dialog.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { fmtPrice } from '../../../utils/formatters.js';

export function EntryPlanDialog({
  open,
  onOpenChange,
  stock,
  plan,
  lists = [],
  onSavePlan,
  onToggleListMembership
}) {
  const [tab, setTab] = useState('plan');
  const [entryPrice, setEntryPrice] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [condition, setCondition] = useState('below');
  const [alertAbove, setAlertAbove] = useState('');
  const [alertBelow, setAlertBelow] = useState('');
  const [notes, setNotes] = useState('');
  const [techAlerts, setTechAlerts] = useState({
    breakout: true,
    unusualVol: true,
    rsi: false,
    high52w: false
  });

  useEffect(() => {
    if (!open || !stock) return;
    setTab('plan');
    setEntryPrice(plan?.entryPrice ?? '');
    setTargetPrice(plan?.targetPrice ?? '');
    setStopLoss(plan?.stopLoss ?? '');
    setCondition(plan?.condition || 'below');
    setAlertAbove(plan?.alertAbove ?? '');
    setAlertBelow(plan?.alertBelow ?? '');
    setNotes(plan?.notes || '');
    setTechAlerts({
      breakout: plan?.techAlerts?.breakout ?? true,
      unusualVol: plan?.techAlerts?.unusualVol ?? true,
      rsi: plan?.techAlerts?.rsi ?? false,
      high52w: plan?.techAlerts?.high52w ?? false
    });
  }, [open, stock, plan]);

  if (!stock) return null;
  const price = Number(stock.price ?? stock.indicators?.latestClose ?? 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSavePlan(stock.symbol, {
      entryPrice: entryPrice ? Number(entryPrice) : '',
      targetPrice: targetPrice ? Number(targetPrice) : '',
      stopLoss: stopLoss ? Number(stopLoss) : '',
      condition,
      alertAbove: alertAbove ? Number(alertAbove) : '',
      alertBelow: alertBelow ? Number(alertBelow) : '',
      notes: notes.trim(),
      techAlerts,
      updatedAt: Date.now()
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`${stock.symbol} · Research & Plan`}
        className="max-w-lg max-h-[85vh] overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between text-[12.5px] text-ink-secondary">
          <span className="truncate">{stock.name || stock.symbol}</span>
          <span className="ds-num text-ink shrink-0">Current: ₹{fmtPrice(price)}</span>
        </div>

        {/* Sub-tabs inside dialog */}
        <div className="mb-4 inline-flex items-center gap-1 rounded-full bg-subtle/80 p-1 border border-[rgba(24,17,16,0.05)]">
          {[
            { id: 'plan', label: 'Entry & Alerts' },
            { id: 'notes', label: 'Research Notes' },
            { id: 'lists', label: 'Lists' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-3 py-1 text-xs font-normal transition-all cursor-pointer ${
                tab === t.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'plan' && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11.5px] text-ink-secondary mb-1">Planned Entry (₹)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={entryPrice}
                    onChange={(e) => setEntryPrice(e.target.value)}
                    placeholder="e.g. 680"
                    className="ds-num w-full h-9 rounded-xl border border-[rgba(24,17,16,0.12)] bg-canvas px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] text-ink-secondary mb-1">Target Price (₹)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    placeholder="e.g. 780"
                    className="ds-num w-full h-9 rounded-xl border border-[rgba(24,17,16,0.12)] bg-canvas px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] text-ink-secondary mb-1">Stop-Loss Ref (₹)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    placeholder="e.g. 650"
                    className="ds-num w-full h-9 rounded-xl border border-[rgba(24,17,16,0.12)] bg-canvas px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] text-ink-secondary mb-1">Entry Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full h-9 rounded-xl border border-[rgba(24,17,16,0.12)] bg-canvas px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
                >
                  <option value="below">Pullback to / below planned entry</option>
                  <option value="above">Breakout at / above planned entry</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
                <div>
                  <label className="block text-[11.5px] text-ink-secondary mb-1">Price Above Alert (₹)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={alertAbove}
                    onChange={(e) => setAlertAbove(e.target.value)}
                    placeholder="Optional"
                    className="ds-num w-full h-9 rounded-xl border border-[rgba(24,17,16,0.12)] bg-canvas px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] text-ink-secondary mb-1">Price Below Alert (₹)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={alertBelow}
                    onChange={(e) => setAlertBelow(e.target.value)}
                    placeholder="Optional"
                    className="ds-num w-full h-9 rounded-xl border border-[rgba(24,17,16,0.12)] bg-canvas px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="pt-1">
                <div className="text-[11.5px] text-ink-secondary mb-2">Technical Signals to Monitor</div>
                <div className="grid grid-cols-2 gap-2 text-[12.5px] text-ink">
                  {[
                    { key: 'breakout', label: 'Breakout / Setup' },
                    { key: 'unusualVol', label: 'Unusual Volume' },
                    { key: 'rsi', label: 'RSI Thresholds' },
                    { key: 'high52w', label: '52-Week Extremes' }
                  ].map((opt) => (
                    <label key={opt.key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(techAlerts[opt.key])}
                        onChange={(e) =>
                          setTechAlerts((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                        }
                        className="accent-[#8f4a32]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'notes' && (
            <div>
              <label className="block text-[11.5px] text-ink-secondary mb-1.5">
                Private Research Notes (stored locally)
              </label>
              <textarea
                rows={5}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Why I shortlisted this stock, fundamentals I liked, key technical levels, or invalidation criteria..."
                className="w-full rounded-2xl border border-[rgba(24,17,16,0.12)] bg-canvas p-3 text-[13px] text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent resize-y"
              />
            </div>
          )}

          {tab === 'lists' && (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              <div className="text-[11.5px] text-ink-secondary mb-1">
                Assign {stock.symbol} to one or more lists:
              </div>
              {lists
                .filter((l) => !l.system)
                .map((l) => {
                  const checked = Array.isArray(l.symbols) && l.symbols.includes(stock.symbol);
                  return (
                    <label
                      key={l.id}
                      className="flex items-center justify-between rounded-xl border border-[rgba(24,17,16,0.07)] bg-canvas/60 px-3 py-2 text-[13px] text-ink cursor-pointer hover:bg-subtle/40"
                    >
                      <span>{l.name}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleListMembership(l.id, stock.symbol)}
                        className="accent-[#8f4a32]"
                      />
                    </label>
                  );
                })}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[rgba(24,17,16,0.06)]">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
