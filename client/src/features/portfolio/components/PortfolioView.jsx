import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Upload, Wallet } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import {
  deleteHoldingAPI,
  fetchPortfolioAPI,
  importHoldingsAPI,
  refreshPortfolioAPI,
  savePortfolioPlanAPI,
  updateCashBalanceAPI
} from '../../../services/api.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { DashboardSkeleton } from '../../../components/common/PageSkeletons.jsx';
import { PortfolioHeader } from './PortfolioHeader.jsx';
import { PortfolioSnapshot } from './PortfolioSnapshot.jsx';
import { HoldingsTable } from './HoldingsTable.jsx';
import { HoldingDetailWorkspace } from './HoldingDetailWorkspace.jsx';
import { parseHoldingsFile } from '../utils/parseHoldingsFile.js';
import { fmtPrice } from '../../../utils/formatters.js';

export function PortfolioView() {
  const { user, setAuthModalOpen } = useAuth();
  const { allStocks, openStockDetail } = useScreener();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [detailSymbol, setDetailSymbol] = useState(null);

  // Cash balance editor
  const [editingCash, setEditingCash] = useState(false);
  const [cashInput, setCashInput] = useState('65000');

  // Excel / CSV import drawer
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [parsedFile, setParsedFile] = useState(null); // { fileName, holdings, meta }
  const [importing, setImporting] = useState(false);
  const [showManualPaste, setShowManualPaste] = useState(false);

  const loadPortfolio = useCallback(async () => {
    if (!user) {
      setData(null);
      setDetailSymbol(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetchPortfolioAPI();
      setData(res);
      setCashInput(String(res?.summary?.cashBalance ?? 0));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handleSyncHoldings = async () => {
    setSyncing(true);
    setError('');
    try {
      const res = await refreshPortfolioAPI();
      setData(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveCash = async (e) => {
    e.preventDefault();
    const val = Number(cashInput);
    if (!Number.isFinite(val) || val < 0) return;
    try {
      const res = await updateCashBalanceAPI(val);
      setData(res);
      setEditingCash(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const result = await parseHoldingsFile(file);
      setParsedFile({ fileName: file.name, ...result });
    } catch (err) {
      setParsedFile(null);
      setError(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setImporting(true);
    try {
      let payload = parsedFile?.holdings || [];
      if (payload.length === 0 && importText.trim()) {
        const lines = importText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        payload = lines
          .map((line) => {
            const parts = line.split(/[,\t]+/).map((p) => p.trim());
            if (parts.length < 3) return null;
            return {
              symbol: parts[0],
              qty: Number(parts[1]),
              avgBuyPrice: Number(parts[2]),
              name: parts[3] || parts[0]
            };
          })
          .filter((x) => x && Number.isFinite(x.qty) && Number.isFinite(x.avgBuyPrice));
      }

      if (payload.length === 0) {
        setError('Upload a Groww .xlsx/.csv statement or paste holdings rows first.');
        setImporting(false);
        return;
      }

      const res = await importHoldingsAPI(payload);
      setData(res);
      setImportOpen(false);
      setParsedFile(null);
      setImportText('');
      setShowManualPaste(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteHolding = async (symbol) => {
    try {
      const res = await deleteHoldingAPI(symbol);
      setData(res);
      if (detailSymbol === symbol) setDetailSymbol(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSavePlan = async (plan) => {
    const res = await savePortfolioPlanAPI(plan);
    setData((prev) => (prev ? { ...prev, savedPlans: res.savedPlans } : prev));
  };

  const holdings = data?.holdings || [];
  const summary = data?.summary || {};
  const activeDetailHolding = useMemo(
    () => (detailSymbol ? holdings.find((h) => h.symbol === detailSymbol) || null : null),
    [holdings, detailSymbol]
  );

  if (!user) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <Card className="text-center">
          <CardContent className="py-10 space-y-4">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[20px] font-normal text-ink">Sign in to open your Portfolio</h2>
              <p className="mt-1.5 text-[13.5px] text-[#858585]">
                Track your holdings and click any stock to inspect AI signals and averaging scenarios.
              </p>
            </div>
            <Button variant="primary" onClick={() => setAuthModalOpen(true)}>
              Sign In to Continue
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-5">
      {!activeDetailHolding && (
        <PortfolioHeader
          updatedAt={data?.updatedAt}
          syncing={syncing}
          loading={loading}
          onSync={handleSyncHoldings}
          onToggleImport={() => setImportOpen((v) => !v)}
        />
      )}

      {error && (
        <div className="rounded-xl border border-[#C75C56]/30 bg-[#fdf5f5] px-4 py-3 text-[13px] text-bear">
          {error}
        </div>
      )}

      {/* Excel / CSV Import Drawer */}
      {importOpen && !activeDetailHolding && (
        <Card>
          <CardHeader className="border-b border-[#ECEAE5] pb-4">
            <div>
              <CardTitle>Import Holdings Statement</CardTitle>
              <p className="mt-1 text-[12.5px] text-ink-secondary">
                Upload your Groww Excel (.xlsx) or CSV holdings statement
              </p>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleImportSubmit} className="space-y-4">
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[rgba(24,17,16,0.18)] bg-[#F7F5F0]/70 px-5 py-6 text-center hover:border-accent/50 hover:bg-[#F7F5F0] transition-colors cursor-pointer">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface border border-[rgba(24,17,16,0.08)] text-accent">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div className="text-[13.5px] text-ink">
                  {parsedFile ? parsedFile.fileName : 'Choose Groww .xlsx or .csv file'}
                </div>
                <div className="text-[11.5px] text-ink-muted">
                  Supports .xlsx, .xls, and .csv exports
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>

              {parsedFile && (
                <div className="rounded-xl border border-[#ECEAE5] bg-[#F7F5F0]/60 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <span className="text-ink">
                      {parsedFile.holdings.length} holdings ready to import
                      {parsedFile.meta?.statementDate ? ` · As on ${parsedFile.meta.statementDate}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setParsedFile(null)}
                      className="text-[11.5px] text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="divide-y divide-[#ECEAE5] max-h-44 overflow-y-auto text-[12px]">
                    {parsedFile.holdings.map((h, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 py-2">
                        <span className="text-ink truncate">{h.name || h.symbol}</span>
                        <span className="ds-num text-ink-secondary shrink-0">
                          {h.qty} sh · ₹{fmtPrice(h.avgBuyPrice)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setShowManualPaste((v) => !v)}
                  className="text-[12px] text-ink-secondary hover:text-ink underline underline-offset-2 cursor-pointer"
                >
                  {showManualPaste ? 'Hide manual paste' : 'Or paste CSV rows manually'}
                </button>
                {showManualPaste && (
                  <textarea
                    rows={4}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder={'HEROMOTORS, 360, 162.20\nSYRMA, 20, 1698.20\nLUPIN, 12, 2357.03'}
                    className="mt-2.5 w-full rounded-xl border border-[#ECEAE5] bg-[#F7F5F0] p-3 text-[13px] text-ink focus:outline-none focus:border-accent"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setImportOpen(false);
                    setParsedFile(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={importing}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {importing
                      ? 'Importing...'
                      : parsedFile
                      ? `Import ${parsedFile.holdings.length} Holdings`
                      : 'Import Holdings'}
                  </span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {activeDetailHolding ? (
        <HoldingDetailWorkspace
          holding={activeDetailHolding}
          cashBalance={summary.cashBalance ?? 0}
          canOpenFullPage={allStocks.some((s) => s.symbol === activeDetailHolding.symbol)}
          onBack={() => setDetailSymbol(null)}
          onOpenFullPage={() => {
            const match = allStocks.find((s) => s.symbol === activeDetailHolding.symbol);
            if (match) openStockDetail(match);
          }}
          onDelete={handleDeleteHolding}
          onSavePlan={handleSavePlan}
        />
      ) : (
        <>
          <PortfolioSnapshot
            summary={summary}
            risk={data?.risk || {}}
            editingCash={editingCash}
            cashInput={cashInput}
            setCashInput={setCashInput}
            setEditingCash={setEditingCash}
            onSaveCash={handleSaveCash}
          />

          <HoldingsTable
            holdings={holdings}
            onOpenDetail={(sym) => setDetailSymbol(sym)}
            loading={loading}
          />
        </>
      )}
    </div>
  );
}
