import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as XLSX from 'xlsx';
import { RefreshCw, Upload } from 'lucide-react-native';
import { useApp } from '../context/AuthContext';
import { api } from '../services/api';
import { Badge } from '../components/Badge';
import { COLORS, fmt, fmtPrice } from '../theme/tokens';

function normHeader(val) {
  return String(val || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function toNum(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  const n = Number(String(val || '').replace(/[₹,\s]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

export function PortfolioScreen({ navigation }) {
  const { user, stocks } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getPortfolio();
      setData(res);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSync = async () => {
    Haptics.selectionAsync();
    setSyncing(true);
    try {
      const res = await api.refreshPortfolio();
      setData(res);
    } finally {
      setSyncing(false);
    }
  };

  const handleImportGroww = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'text/csv'
        ],
        copyToCacheDirectory: true
      });
      if (picked.canceled || !picked.assets?.[0]) return;

      Haptics.selectionAsync();
      setSyncing(true);
      const resFile = await fetch(picked.assets[0].uri);
      const buf = await resFile.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });

      let headerIdx = -1;
      let colIdx = { stockName: -1, symbol: -1, isin: -1, qty: -1, avgPrice: -1 };
      for (let i = 0; i < Math.min(rows.length, 30); i++) {
        const headers = rows[i].map(normHeader);
        const stockNameCol = headers.findIndex((h) => h === 'stock name' || h === 'company name' || h === 'name');
        const symbolCol = headers.findIndex((h) => h === 'symbol' || h === 'ticker');
        const isinCol = headers.findIndex((h) => h === 'isin' || h === 'isin code');
        const qtyCol = headers.findIndex((h) => h === 'quantity' || h === 'qty');
        const avgCol = headers.findIndex(
          (h) => h === 'average buy price' || h === 'avg buy price' || h === 'avg price'
        );
        if (qtyCol !== -1 && avgCol !== -1 && (stockNameCol !== -1 || symbolCol !== -1 || isinCol !== -1)) {
          headerIdx = i;
          colIdx = { stockName: stockNameCol, symbol: symbolCol, isin: isinCol, qty: qtyCol, avgPrice: avgCol };
          break;
        }
      }

      const holdings = [];
      if (headerIdx !== -1) {
        for (let i = headerIdx + 1; i < rows.length; i++) {
          const r = rows[i];
          const qty = toNum(r[colIdx.qty]);
          const avgBuyPrice = toNum(r[colIdx.avgPrice]);
          if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(avgBuyPrice) || avgBuyPrice <= 0) continue;
          const symbol = colIdx.symbol !== -1 ? String(r[colIdx.symbol] || '').trim() : '';
          const isin = colIdx.isin !== -1 ? String(r[colIdx.isin] || '').trim() : '';
          const name = colIdx.stockName !== -1 ? String(r[colIdx.stockName] || '').trim() : symbol;
          if (symbol || isin || name) holdings.push({ symbol, isin, name, qty, avgBuyPrice });
        }
      }

      if (holdings.length === 0) {
        Alert.alert('No Holdings Found', 'Please select a valid Groww .xlsx or .csv holdings statement.');
        return;
      }

      const updated = await api.importHoldings(holdings);
      setData(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Imported', `Updated ${holdings.length} holdings from your statement.`);
    } catch (err) {
      Alert.alert('Import Failed', err.message || 'Could not parse file.');
    } finally {
      setSyncing(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Sign in to open your Portfolio</Text>
          <Text style={styles.emptySub}>
            Import your Groww .xlsx statement and track AI signals &amp; averaging zones on mobile.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              Haptics.selectionAsync();
              navigation.navigate('Auth');
            }}
          >
            <Text style={styles.primaryBtnText}>Sign In to Continue</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.accent} size="large" />
      </View>
    );
  }

  const summary = data?.summary || {};
  const holdings = data?.holdings || [];
  const isOverallPos = (summary.overallPnlRs || 0) >= 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={syncing} onRefresh={handleSync} tintColor={COLORS.accent} />}
    >
      {/* Top Action Strip */}
      <View style={styles.actionBar}>
        <TouchableOpacity onPress={handleSync} style={styles.secondaryAction}>
          <RefreshCw size={14} color={COLORS.ink} />
          <Text style={styles.secondaryActionText}>{syncing ? 'Syncing...' : 'Sync'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleImportGroww} style={styles.primaryAction}>
          <Upload size={14} color="#FFFFFF" />
          <Text style={styles.primaryActionText}>Import .xlsx / CSV</Text>
        </TouchableOpacity>
      </View>

      {/* Portfolio Snapshot */}
      <View style={styles.card}>
        <View style={styles.snapGrid}>
          <View style={styles.snapCell}>
            <Text style={styles.metricLabel}>CURRENT VALUE</Text>
            <Text style={styles.snapVal}>₹{fmtPrice(summary.currentValue)}</Text>
            <Text style={styles.metricSub}>{holdings.length} holdings</Text>
          </View>
          <View style={styles.snapCell}>
            <Text style={styles.metricLabel}>TOTAL INVESTED</Text>
            <Text style={styles.snapVal}>₹{fmtPrice(summary.totalInvested)}</Text>
          </View>
          <View style={styles.snapCell}>
            <Text style={styles.metricLabel}>OVERALL P&amp;L</Text>
            <Text style={[styles.snapVal, { color: isOverallPos ? COLORS.bull : COLORS.bear }]}>
              {isOverallPos ? '+' : '-'}₹{fmtPrice(Math.abs(summary.overallPnlRs || 0))}
            </Text>
            <Text style={[styles.metricSub, { color: isOverallPos ? COLORS.bull : COLORS.bear }]}>
              {isOverallPos ? '+' : ''}{fmt(summary.overallPnlPct, 2)}%
            </Text>
          </View>
          <View style={styles.snapCell}>
            <Text style={styles.metricLabel}>AVAILABLE CASH</Text>
            <Text style={[styles.snapVal, { color: COLORS.accent }]}>₹{fmtPrice(summary.cashBalance)}</Text>
          </View>
        </View>
      </View>

      {/* Holdings List */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>My Holdings</Text>
          <Badge tone="neutral">{holdings.length}</Badge>
        </View>

        {holdings.map((h, idx) => {
          const isPos = h.pnlRs >= 0;
          const match = stocks.find((s) => s.symbol === h.symbol);
          return (
            <TouchableOpacity
              key={h.symbol}
              onPress={() => {
                Haptics.selectionAsync();
                navigation.navigate('StockDetail', {
                  stock: match || { symbol: h.symbol, name: h.name, price: h.currentPrice }
                });
              }}
              style={[styles.holdingRow, idx === holdings.length - 1 && styles.rowLast]}
            >
              <View style={styles.rowTop}>
                <View style={styles.flex1}>
                  <Text style={styles.symbol}>{h.symbol}</Text>
                  <Text style={styles.subMeta}>
                    {h.qty} sh · Avg ₹{fmtPrice(h.avgBuyPrice)}
                  </Text>
                </View>
                <View style={styles.rightCol}>
                  <Text style={styles.price}>₹{fmtPrice(h.currentValue)}</Text>
                  <Text style={[styles.chg, { color: isPos ? COLORS.bull : COLORS.bear }]}>
                    {isPos ? '+' : ''}₹{fmtPrice(Math.abs(h.pnlRs))} ({isPos ? '+' : ''}{fmt(h.pnlPct, 2)}%)
                  </Text>
                </View>
              </View>

              <View style={styles.rowBottom}>
                <Badge tone={h.signal === 'HOLD' ? 'bull' : 'accent'}>
                  {h.signal || 'HOLD'} · {Number(h.conviction || 0).toFixed(1)}/10
                </Badge>
                <Text style={styles.ltp}>LTP ₹{fmtPrice(h.currentPrice)}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  center: { flex: 1, backgroundColor: COLORS.canvas, alignItems: 'center', justifyContent: 'center' },
  emptyWrap: { flex: 1, backgroundColor: COLORS.canvas, padding: 20, justifyContent: 'center' },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12
  },
  emptyTitle: { fontSize: 19, color: COLORS.ink, textAlign: 'center' },
  emptySub: { fontSize: 13.5, color: COLORS.inkSecondary, textAlign: 'center', lineHeight: 20 },
  primaryBtn: { marginTop: 8, backgroundColor: COLORS.accent, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14 },
  actionBar: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  secondaryActionText: { fontSize: 13, color: COLORS.ink },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  primaryActionText: { fontSize: 13, color: '#FFFFFF' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  snapGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  snapCell: { width: '46%' },
  metricLabel: { fontSize: 10.5, letterSpacing: 0.6, color: COLORS.inkMuted },
  snapVal: { fontSize: 19, color: COLORS.ink, marginTop: 4 },
  metricSub: { fontSize: 12, color: COLORS.inkSecondary, marginTop: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  cardTitle: { fontSize: 18, color: COLORS.ink },
  holdingRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: 10 },
  rowLast: { borderBottomWidth: 0, paddingBottom: 4 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  flex1: { flex: 1 },
  symbol: { fontSize: 15, color: COLORS.ink },
  subMeta: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  price: { fontSize: 15, color: COLORS.ink },
  chg: { fontSize: 12.5, marginTop: 2 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ltp: { fontSize: 12, color: COLORS.inkMuted }
});
