import React from 'react';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function PortfolioSnapshot({
  summary = {},
  risk = {},
  editingCash,
  cashInput,
  setCashInput,
  setEditingCash,
  onSaveCash
}) {
  const totalPnlPos = (summary.totalPnlRs || 0) >= 0;
  const dayPnlPos = (summary.dayPnlRs || 0) >= 0;
  const equityPct = risk.equityPct ?? 70;
  const cashPct = risk.cashPct ?? 30;

  return (
    <section className="rounded-[22px] bg-gradient-to-br from-[#181110] via-[#271a17] to-[#4a251a] p-5 sm:p-7 text-[#faf6f0] shadow-[0_14px_34px_rgba(24,17,16,0.14)]">
      {/* Top row: Title + Subtitle (left) & Current Portfolio Value (right) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] sm:text-[30px] font-light tracking-[-0.02em] text-[#faf6f0] leading-tight">
            My Portfolio
          </h1>
          <p className="mt-1.5 text-[13.5px] font-normal text-[#faf6f0]/65">
            {summary.count || 0} holdings tracked · Click any stock for AI guidance
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <div className="text-[10px] uppercase tracking-[0.09em] text-[#faf6f0]/55">
            Current Value
          </div>
          <div className="ds-num mt-1 text-[30px] sm:text-[36px] font-light tracking-[-0.03em] leading-none text-[#faf6f0]">
            ₹{fmtPrice(summary.totalCurrent || 0)}
          </div>
        </div>
      </div>

      {/* Bottom row: 4 compact inline metrics + Equity/Cash allocation bar */}
      <div className="mt-5 pt-4 border-t border-white/10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-2 gap-y-3 sm:flex sm:flex-wrap sm:items-center">
          <div className="pr-4 sm:pr-6">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
              Invested
            </div>
            <div className="ds-num mt-0.5 text-[16px] sm:text-[18px] font-light text-[#faf6f0]">
              ₹{fmtPrice(summary.totalInvested || 0)}
            </div>
          </div>

          <div className="sm:border-l sm:border-white/12 sm:px-6">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
              Overall P&amp;L
            </div>
            <div className={`ds-num mt-0.5 text-[16px] sm:text-[18px] font-light ${totalPnlPos ? 'text-[#6bc49c]' : 'text-[#e2857a]'}`}>
              {totalPnlPos ? '+' : '-'}₹{fmtPrice(Math.abs(summary.totalPnlRs || 0))}
              <span className="ml-1.5 text-[12px] opacity-85">
                ({totalPnlPos ? '+' : ''}{fmt(summary.totalPnlPct || 0, 2)}%)
              </span>
            </div>
          </div>

          <div className="sm:border-l sm:border-white/12 sm:px-6">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
              Today&apos;s P&amp;L
            </div>
            <div className={`ds-num mt-0.5 text-[16px] sm:text-[18px] font-light ${dayPnlPos ? 'text-[#6bc49c]' : 'text-[#e2857a]'}`}>
              {dayPnlPos ? '+' : '-'}₹{fmtPrice(Math.abs(summary.dayPnlRs || 0))}
              <span className="ml-1.5 text-[12px] opacity-85">
                ({dayPnlPos ? '+' : ''}{fmt(summary.dayPnlPct || 0, 2)}%)
              </span>
            </div>
          </div>

          <div className="sm:border-l sm:border-white/12 sm:pl-6">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
              <span>Available Cash</span>
              {!editingCash && (
                <button
                  type="button"
                  onClick={() => setEditingCash(true)}
                  className="normal-case tracking-normal text-[#e8a89e] hover:underline cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>
            {editingCash ? (
              <form onSubmit={onSaveCash} className="mt-1 flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  className="ds-num h-7 w-24 rounded-lg border border-white/25 bg-white/10 px-2 text-[12.5px] text-[#faf6f0] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-7 rounded-lg bg-[#985B43] px-2.5 text-[11px] text-[#faf6f0] cursor-pointer"
                >
                  Save
                </button>
              </form>
            ) : (
              <div className="ds-num mt-0.5 text-[16px] sm:text-[18px] font-light text-[#dfb06c]">
                ₹{fmtPrice(summary.cashBalance ?? 0)}
              </div>
            )}
          </div>
        </div>

        {/* Sleek compact Equity vs Cash bar */}
        <div className="flex flex-col gap-1.5 lg:items-end shrink-0">
          <div className="flex items-center justify-between gap-3 w-40 sm:w-44 text-[10px] uppercase tracking-[0.08em] text-[#faf6f0]/55 ds-num">
            <span>{equityPct}% Equity</span>
            <span>{cashPct}% Cash</span>
          </div>
          <div className="flex h-[3px] w-40 sm:w-44 overflow-hidden rounded-full bg-white/12">
            <div className="bg-[#985B43]" style={{ width: `${equityPct}%` }} />
            <div className="bg-[#6bc49c]" style={{ width: `${cashPct}%` }} />
          </div>
        </div>
      </div>
    </section>
  );
}
