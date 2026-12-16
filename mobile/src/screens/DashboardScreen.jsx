import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { COLORS, fmt, fmtPrice } from '../theme/tokens';

export function DashboardScreen({ navigation }) {
  const { stocks, loadingStocks, refreshStocks } = useApp();
  const [filter, setFilter] = useState('ALL');

  const breadth = useMemo(() => {
    let adv = 0;
    let dec = 0;
    let unc = 0;
    for (const s of stocks) {
      const chg = Number(s.changePercent ?? s.indicators?.change1D ?? 0);
      if (chg > 0.05) adv++;
      else if (chg < -0.05) dec++;
      else unc++;
    }
    const total = stocks.length || 1;
    return {
      adv,
      dec,
      unc,
      advPct: Math.round((adv / total) * 100),
      decPct: Math.round((dec / total) * 100),
      uncPct: Math.round((unc / total) * 100)
    };
  }, [stocks]);

  const opportunities = useMemo(() => {
    return stocks
      .filter((s) => {
        const opp = s.actionableOpportunity || s.opportunity;
        const eq = Number(opp?.entryQualityScore ?? s.conviction?.score ?? 0);
        if (eq < 6) return false;
        if (filter === 'READY') return opp?.status === 'READY TO ENTER';
        if (filter === 'WAIT') return opp?.status === 'WAIT FOR ENTRY';
        return opp?.status !== 'AVOID FOR NOW';
      })
      .sort(
        (a, b) =>
          Number(b.actionableOpportunity?.entryQualityScore ?? b.conviction?.score ?? 0) -
          Number(a.actionableOpportunity?.entryQualityScore ?? a.conviction?.score ?? 0)
      )
      .slice(0, 25);
  }, [stocks, filter]);

  const openDetail = (stock) => {
    Haptics.selectionAsync();
    navigation.navigate('StockDetail', { stock });
  };

  if (loadingStocks && stocks.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.accent} size="large" />
        <Text style={styles.loadingText}>Loading Nifty 500 intelligence...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loadingStocks} onRefresh={refreshStocks} tintColor={COLORS.accent} />
      }
    >
      {/* Market Breadth Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Market Breadth</Text>
            <Text style={styles.cardSubtitle}>Nifty 500 advancing vs declining</Text>
          </View>
          <Badge tone="neutral">{stocks.length} tracked</Badge>
        </View>

        <View style={styles.breadthBar}>
          <View style={{ flex: breadth.adv || 1, backgroundColor: COLORS.bull }} />
          <View style={{ flex: breadth.unc || 0.2, backgroundColor: COLORS.subtle }} />
          <View style={{ flex: breadth.dec || 1, backgroundColor: COLORS.bear }} />
        </View>

        <View style={styles.breadthGrid}>
          <View>
            <Text style={styles.metricLabel}>ADVANCING</Text>
            <Text style={[styles.breadthVal, { color: COLORS.bull }]}>{breadth.adv}</Text>
            <Text style={styles.metricSub}>{breadth.advPct}%</Text>
          </View>
          <View>
            <Text style={styles.metricLabel}>DECLINING</Text>
            <Text style={[styles.breadthVal, { color: COLORS.bear }]}>{breadth.dec}</Text>
            <Text style={styles.metricSub}>{breadth.decPct}%</Text>
          </View>
          <View>
            <Text style={styles.metricLabel}>UNCHANGED</Text>
            <Text style={[styles.breadthVal, { color: COLORS.ink }]}>{breadth.unc}</Text>
            <Text style={styles.metricSub}>{breadth.uncPct}%</Text>
          </View>
        </View>
      </View>

      {/* Opportunities Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <Text style={styles.cardTitle}>Opportunities</Text>
            <Text style={styles.cardSubtitle}>Entry quality first · pullbacks &amp; breakouts</Text>
          </View>
        </View>

        <View style={styles.filterRow}>
          {[
            { id: 'ALL', label: 'All' },
            { id: 'READY', label: 'Ready' },
            { id: 'WAIT', label: 'Wait' }
          ].map((f) => {
            const active = filter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => {
                  Haptics.selectionAsync();
                  setFilter(f.id);
                }}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {opportunities.map((stock, idx) => {
          const opp = stock.actionableOpportunity || stock.opportunity || {};
          const price = stock.price ?? stock.indicators?.latestClose ?? 0;
          const score = Number(opp.entryQualityScore ?? stock.conviction?.score ?? 0);
          const status = opp.status || 'WAIT FOR ENTRY';
          const targetPct = opp.targetPct ?? stock.conviction?.expectedUpsidePct ?? 0;

          return (
            <TouchableOpacity
              key={stock.symbol}
              onPress={() => openDetail(stock)}
              activeOpacity={0.7}
              style={[styles.row, idx === opportunities.length - 1 && styles.rowLast]}
            >
              <View style={styles.rowTop}>
                <View style={styles.flex1}>
                  <Text style={styles.symbol}>{stock.symbol}</Text>
                  <Text style={styles.company} numberOfLines={1}>
                    {stock.name || stock.symbol}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.price}>₹{fmtPrice(price)}</Text>
                  <View style={styles.eqPill}>
                    <Text style={styles.eqText}>EQ {score.toFixed(1)}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.rowBottom}>
                <Badge tone={status === 'READY TO ENTER' ? 'bull' : 'accent'}>
                  {status}
                </Badge>
                <Text style={styles.upside}>+{fmt(targetPct, 1)}% est.</Text>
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
  center: { flex: 1, backgroundColor: COLORS.canvas, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 13, color: COLORS.inkSecondary },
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
  cardTitle: { fontSize: 18, fontWeight: '400', color: COLORS.ink },
  cardSubtitle: { fontSize: 13, color: COLORS.inkSecondary, marginTop: 2 },
  breadthBar: {
    flexDirection: 'row',
    height: 9,
    borderRadius: 999,
    overflow: 'hidden',
    gap: 2,
    marginBottom: 18
  },
  breadthGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  metricLabel: { fontSize: 10.5, letterSpacing: 0.6, color: COLORS.inkMuted },
  breadthVal: { fontSize: 24, fontWeight: '300', marginTop: 4 },
  metricSub: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 2 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.subtle
  },
  filterPillActive: { backgroundColor: COLORS.accent },
  filterText: { fontSize: 12, color: COLORS.inkSecondary },
  filterTextActive: { color: '#FFFFFF' },
  row: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10
  },
  rowLast: { borderBottomWidth: 0, paddingBottom: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  symbol: { fontSize: 15, color: COLORS.ink },
  company: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 2 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  price: { fontSize: 14.5, color: COLORS.ink },
  eqPill: { backgroundColor: COLORS.subtle, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  eqText: { fontSize: 11, color: COLORS.ink },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  upside: { fontSize: 12.5, color: COLORS.bull }
});
