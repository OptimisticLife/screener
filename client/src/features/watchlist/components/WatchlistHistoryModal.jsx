import React from 'react';
import { Dialog, DialogContent } from '../../../components/ui/dialog.jsx';

export function WatchlistHistoryModal({ open, onOpenChange, history = [] }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Watchlist Activity" className="max-w-md max-h-[80vh] overflow-y-auto">
        {history.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-ink-secondary">
            No watchlist activity recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {history.map((item) => {
              const dt = new Date(item.timestamp);
              const label =
                item.action === 'added'
                  ? 'Added to watchlist'
                  : item.action === 'removed'
                  ? 'Removed from watchlist'
                  : item.action === 'plan_updated'
                  ? 'Updated entry plan'
                  : 'Activity';

              return (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13px] text-ink truncate">
                      <span className="ds-num">{item.symbol}</span> · {label}
                    </div>
                    {item.name && (
                      <div className="text-[11.5px] text-ink-muted truncate">{item.name}</div>
                    )}
                  </div>
                  <div className="ds-num text-[11px] text-ink-muted shrink-0">
                    {dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })},{' '}
                    {dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
