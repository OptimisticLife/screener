import React, { useState, useRef, useEffect } from 'react';
import { SlidersHorizontal, Check } from 'lucide-react';
import { Button } from '../../../components/ui/button.jsx';

export const INDICATOR_OPTIONS = [
  { key: 'sma20', label: 'SMA 20', color: '#8f4a32' },
  { key: 'sma50', label: 'SMA 50', color: '#2e7d5b' },
  { key: 'sma200', label: 'SMA 200', color: '#6b5e57' },
  { key: 'ema20', label: 'EMA 20', color: '#2563eb' },
  { key: 'ema50', label: 'EMA 50', color: '#b4691e' },
  { key: 'bb', label: 'Bollinger Bands', color: '#7c3aed' },
  { key: 'vwap', label: 'VWAP', color: '#0284c7' }
];

export function TechnicalIndicatorSelector({ active = {}, onToggle }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const activeCount = Object.values(active).filter(Boolean).length;

  return (
    <div className="relative" ref={ref}>
      <Button
        variant={activeCount > 0 ? 'secondary' : 'ghost'}
        size="sm"
        onClick={() => setOpen((v) => !v)}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span>Indicators{activeCount > 0 ? ` (${activeCount})` : ''}</span>
      </Button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 rounded-2xl border border-[rgba(24,17,16,0.08)] bg-surface p-2 shadow-[0_14px_34px_rgba(24,17,16,0.1)]">
          <div className="px-2.5 py-1.5 text-[11px] uppercase tracking-wider text-ink-muted">
            Chart Overlays
          </div>
          {INDICATOR_OPTIONS.map((opt) => {
            const isOn = Boolean(active[opt.key]);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onToggle(opt.key)}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs text-ink hover:bg-subtle/60 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: opt.color }} />
                  <span>{opt.label}</span>
                </span>
                {isOn && <Check className="h-3.5 w-3.5 text-accent" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
