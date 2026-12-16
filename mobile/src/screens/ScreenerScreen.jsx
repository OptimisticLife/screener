import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Search } from 'lucide-react-native';
import { useApp } from '../context/AuthContext';
import { Badge } from '../components/Badge';
import { COLORS, fmt, fmtPrice } from '../theme/tokens';

export function ScreenerScreen({ navigation }) {
  const { stocks, loadingStocks, refreshStocks } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    return stocks.filter((s) => {
      if (q && !s.symbol?.includes(q) && !s.name?.toUpperCase().includes(q)) return false;
      if (filter === 'BREAKOUT') return s.setup?.type === 'breakout' || s._breakout;
      if (filter === 'REVERSAL') return s.setup?.type === 'reversal' || s._reversal;
      if (filter === 'READY') return s.actionableOpportunity?.status === 'READY TO ENTER';
      return true;
    });
  }, [stocks, query, filter]);

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Search size={16} color={COLORS.inkMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search Nifty 500 stock..."
            placeholderTextColor={COLORS.inkMuted}
            style={styles.input}
            autoCapitalize="characters"
            returnKeyType="search"
          />
        </View>

        <View style={styles.filterRow}>
          {[
            { id: 'ALL', label: `All (${stocks.length})` },
            { id: 'READY', label: 'Ready' },
            { id: 'BREAKOUT', label: 'Breakouts' },
            { id: 'REVERSAL', label: 'Reversals' }
          ].map((f) => {
            const active = filter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => {
                  Haptics.selectionAsync();
                  setFilter(f.id);
                }}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.symbol}
        refreshing={loadingStocks}
        onRefresh={refreshStocks}
        contentContainerStyle={styles.listContent}
        initialNumToRender={16}
        maxToRenderPerBatch={20}
        renderItem={({ item }) => {
          const price = item.price ?? item.indicators?.latestClose ?? 0;
          const chg = Number(item.changePercent ?? item.indicators?.change1D ?? 0);
          const isPos = chg >= 0;
          const status = item.actionableOpportunity?.status;

          return (
            <TouchableOpacity
              style={styles.cardRow}
              activeOpacity={0.75}
              onPress={() => {
                Haptics.selectionAsync();
                navigation.navigate('StockDetail', { stock: item });
              }}
            >
              <View style={styles.rowTop}>
                <View style={styles.flex1}>
                  <Text style={styles.symbol}>{item.symbol}</Text>
                  <Text style={styles.company} numberOfLines={1}>
                    {item.name || item.symbol}
                  </Text>
                </View>
                <View style={styles.rightCol}>
                  <Text style={styles.price}>₹{fmtPrice(price)}</Text>
                  <Text style={[styles.chg, { color: isPos ? COLORS.bull : COLORS.bear }]}>
                    {isPos ? '+' : ''}{fmt(chg)}%
                  </Text>
                </View>
              </View>

              {(status || item.sector) && (
                <View style={styles.rowBottom}>
                  {status ? (
                    <Badge tone={status === 'READY TO ENTER' ? 'bull' : 'accent'}>{status}</Badge>
                  ) : (
                    <View />
                  )}
                  <Text style={styles.sector} numberOfLines={1}>
                    {item.sector || 'NSE'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  searchWrap: { padding: 16, paddingBottom: 10, gap: 10 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  input: { flex: 1, fontSize: 14, color: COLORS.ink },
  filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.subtle },
  pillActive: { backgroundColor: COLORS.accent },
  pillText: { fontSize: 12, color: COLORS.inkSecondary },
  pillTextActive: { color: '#FFFFFF' },
  listContent: { paddingHorizontal: 16, paddingBottom: 28, gap: 10 },
  cardRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  flex1: { flex: 1 },
  symbol: { fontSize: 15, color: COLORS.ink },
  company: { fontSize: 12.5, color: COLORS.inkSecondary, marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  price: { fontSize: 15, color: COLORS.ink },
  chg: { fontSize: 12.5, marginTop: 2 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  sector: { fontSize: 11.5, color: COLORS.inkMuted, maxWidth: '50%' }
});
