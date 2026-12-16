import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AuthContext';
import { api } from '../services/api';
import { Badge } from '../components/Badge';
import { COLORS, fmt, fmtPrice } from '../theme/tokens';

export function WatchlistScreen({ navigation }) {
  const { user, stocks } = useApp();
  const [predictions, setPredictions] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const savedStocks = useMemo(() => {
    const ids = new Set((user?.watchlist || []).map((id) => String(id).replace(/^NSE:/, '')));
    return stocks.filter((s) => ids.has(s.symbol));
  }, [user, stocks]);

  const loadPredictions = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const res = await api.getWatchlistPredictions();
      setPredictions(res);
    } catch {
      // ignore transient error
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions]);

  if (!user) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Your personal market desk awaits.</Text>
          <Text style={styles.emptySub}>
            Sign in to curate your watchlist, track next-day price outlooks, and sync across web and mobile.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              Haptics.selectionAsync();
              navigation.navigate('Auth');
            }}
          >
            <Text style={styles.primaryBtnText}>Sign In to Unlock Watchlist</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const latestCalls = predictions?.latest || [];
  const stats = predictions?.stats || { totalPoints: 0, maxPoints: 0, accuracyPct: 0, verifiedCount: 0 };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadPredictions} tintColor={COLORS.accent} />
      }
    >
      {/* My Stocks */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>My Stocks</Text>
          <Badge tone="neutral">{savedStocks.length} stocks</Badge>
        </View>

        {savedStocks.length === 0 ? (
          <Text style={styles.emptyRowText}>
            No stocks saved yet. Open any stock from Screener and tap the bookmark icon.
          </Text>
        ) : (
          savedStocks.map((s, idx) => {
            const price = s.price ?? s.indicators?.latestClose ?? 0;
            const chg = Number(s.changePercent ?? s.indicators?.change1D ?? 0);
            const isPos = chg >= 0;
            return (
              <TouchableOpacity
                key={s.symbol}
                onPress={() => {
                  Haptics.selectionAsync();
                  navigation.navigate('StockDetail', { stock: s });
                }}
                style={[styles.row, idx === savedStocks.length - 1 && styles.rowLast]}
              >
                <View style={styles.flex1}>
                  <Text style={styles.symbol}>{s.symbol}</Text>
                  <Text style={styles.company} numberOfLines={1}>{s.name}</Text>
                </View>
                <View style={styles.rightCol}>
                  <Text style={styles.price}>₹{fmtPrice(price)}</Text>
                  <Text style={[styles.chg, { color: isPos ? COLORS.bull : COLORS.bear }]}>
                    {isPos ? '+' : ''}{fmt(chg)}%
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Next-Day Outlook */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Next-Day Outlook</Text>
            <Text style={styles.cardSubtitle}>After-hours forecast · Direction &amp; range</Text>
          </View>
          <TouchableOpacity
            onPress={async () => {
              Haptics.selectionAsync();
              setRefreshing(true);
              try {
                const res = await api.runWatchlistPredictions();
                setPredictions(res);
              } finally {
                setRefreshing(false);
              }
            }}
            style={styles.refreshBtn}
          >
            <Text style={styles.refreshText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.scoreBox}>
          <View>
            <Text style={styles.metricLabel}>ACCURACY SCORE</Text>
            <Text style={styles.scoreVal}>
              {stats.totalPoints}/{stats.maxPoints}
            </Text>
          </View>
          <View>
            <Text style={styles.metricLabel}>HIT RATE</Text>
            <Text style={styles.scoreVal}>
              {stats.verifiedCount > 0 ? `${stats.accuracyPct}%` : 'Pending'}
            </Text>
          </View>
        </View>

        {latestCalls.map((p, idx) => {
          const isPos = p.predictedPct >= 0;
          return (
            <View
              key={`${p.symbol}-${p.baseDate}`}
              style={[styles.outlookRow, idx === latestCalls.length - 1 && styles.rowLast]}
            >
              <View style={styles.outlookTop}>
                <View style={styles.outlookLeft}>
                  <Text style={styles.symbol}>{p.symbol}</Text>
                  <Badge tone={isPos ? 'bull' : 'bear'}>
                    {isPos ? '+' : ''}{fmt(p.predictedPct, 2)}%
                  </Badge>
                </View>
                <Text style={styles.price}>Est. ₹{fmtPrice(p.predictedPrice)}</Text>
              </View>
              <View style={styles.outlookBottom}>
                <Text style={styles.company} numberOfLines={1}>
                  {p.reasons?.[0] || p.paceLabel}
                </Text>
                <Text style={styles.confText}>Conf. {p.confidence}/10</Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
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
  primaryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14
  },
  flex1: { flex: 1 },
  cardTitle: { fontSize: 18, color: COLORS.ink },
  cardSubtitle: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 2 },
  emptyRowText: { fontSize: 13, color: COLORS.inkSecondary, paddingVertical: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  rowLast: { borderBottomWidth: 0, paddingBottom: 4 },
  symbol: { fontSize: 15, color: COLORS.ink },
  company: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 2, flex: 1 },
  rightCol: { alignItems: 'flex-end' },
  price: { fontSize: 14.5, color: COLORS.ink },
  chg: { fontSize: 12.5, marginTop: 2 },
  refreshBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  refreshText: { fontSize: 12, color: COLORS.ink },
  scoreBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.softBg,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8
  },
  metricLabel: { fontSize: 10.5, letterSpacing: 0.6, color: COLORS.inkMuted },
  scoreVal: { fontSize: 18, color: COLORS.ink, marginTop: 4 },
  outlookRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8
  },
  outlookTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  outlookLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  outlookBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  confText: { fontSize: 12, color: COLORS.inkMuted }
});
