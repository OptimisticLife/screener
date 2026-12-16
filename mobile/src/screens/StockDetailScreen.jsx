import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Bookmark } from 'lucide-react-native';
import { useApp } from '../context/AuthContext';
import { api } from '../services/api';
import { Badge } from '../components/Badge';
import { Sparkline } from '../components/Sparkline';
import { COLORS, fmt, fmtPrice } from '../theme/tokens';

export function StockDetailScreen({ route, navigation }) {
  const { stock } = route.params;
  const { user, toggleWatchlist } = useApp();
  const [candles, setCandles] = useState([]);
  const [loadingChart, setLoadingChart] = useState(true);

  const isSaved = (user?.watchlist || []).some(
    (id) => String(id).replace(/^NSE:/, '') === stock.symbol
  );

  useEffect(() => {
    navigation.setOptions({
      title: stock.symbol,
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            Haptics.selectionAsync();
            try {
              await toggleWatchlist(stock);
            } catch (err) {
              Alert.alert('Sign In Required', err.message, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign In', onPress: () => navigation.navigate('Auth') }
              ]);
            }
          }}
          style={{ padding: 6 }}
        >
          <Bookmark
            size={20}
            color={isSaved ? COLORS.accent : COLORS.inkSecondary}
            fill={isSaved ? COLORS.accent : 'none'}
          />
        </TouchableOpacity>
      )
    });
  }, [navigation, stock, isSaved, toggleWatchlist]);

  useEffect(() => {
    let active = true;
    api
      .getStockCandles(stock.symbol, '3M')
      .then((res) => {
        if (active) setCandles(Array.isArray(res?.candles) ? res.candles : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingChart(false);
      });
    return () => {
      active = false;
    };
  }, [stock.symbol]);

  const price = stock.price ?? stock.indicators?.latestClose ?? 0;
  const chg = Number(stock.changePercent ?? stock.indicators?.change1D ?? 0);
  const isPos = chg >= 0;
  const opp = stock.actionableOpportunity || stock.opportunity || {};
  const convScore = Number(opp.entryQualityScore ?? stock.conviction?.score ?? 0);
  const stopLoss = opp.stopLoss ?? stock.tradePlan?.stopLoss;
  const target1 = opp.target1 ?? stock.tradePlan?.targetPrice;
  const rr = opp.riskReward ?? stock.tradePlan?.riskReward;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Price Header */}
      <View style={styles.card}>
        <Text style={styles.name}>{stock.name || stock.symbol}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>₹{fmtPrice(price)}</Text>
          <Text style={[styles.chg, { color: isPos ? COLORS.bull : COLORS.bear }]}>
            {isPos ? '+' : ''}{fmt(chg)}%
          </Text>
        </View>

        <View style={styles.chartBox}>
          {loadingChart ? (
            <ActivityIndicator color={COLORS.accent} />
          ) : candles.length > 1 ? (
            <Sparkline data={candles} positive={isPos} width={300} height={88} />
          ) : (
            <Text style={styles.muted}>Chart history loading</Text>
          )}
        </View>
      </View>

      {/* Conviction & Setup */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Technical Setup</Text>
          <Badge tone={convScore >= 6 ? 'bull' : convScore >= 5 ? 'warn' : 'bear'}>
            Conviction {convScore.toFixed(1)}/10
          </Badge>
        </View>

        <View style={styles.grid}>
          <View style={styles.cell}>
            <Text style={styles.label}>STOP LOSS</Text>
            <Text style={[styles.val, { color: COLORS.bear }]}>
              {stopLoss ? `₹${fmtPrice(stopLoss)}` : '—'}
            </Text>
          </View>
          <View style={styles.cell}>
            <Text style={styles.label}>TARGET</Text>
            <Text style={[styles.val, { color: COLORS.bull }]}>
              {target1 ? `₹${fmtPrice(target1)}` : '—'}
            </Text>
          </View>
          <View style={styles.cell}>
            <Text style={styles.label}>RISK : REWARD</Text>
            <Text style={styles.val}>{rr ? `1 : ${fmt(rr, 2)}` : '—'}</Text>
          </View>
          <View style={styles.cell}>
            <Text style={styles.label}>RSI (14)</Text>
            <Text style={styles.val}>
              {stock.indicators?.rsi14 != null ? fmt(stock.indicators.rsi14, 1) : '—'}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12
  },
  name: { fontSize: 13.5, color: COLORS.inkSecondary },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  price: { fontSize: 28, fontWeight: '300', color: COLORS.ink },
  chg: { fontSize: 15 },
  chartBox: { height: 96, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  muted: { fontSize: 12.5, color: COLORS.inkMuted },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  cardTitle: { fontSize: 17, color: COLORS.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 4 },
  cell: { width: '45%' },
  label: { fontSize: 10.5, letterSpacing: 0.6, color: COLORS.inkMuted },
  val: { fontSize: 17, color: COLORS.ink, marginTop: 4 }
});
