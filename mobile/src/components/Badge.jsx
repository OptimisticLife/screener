import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

const TONES = {
  bull: { bg: COLORS.bullSoft, text: COLORS.bull },
  bear: { bg: COLORS.bearSoft, text: COLORS.bear },
  accent: { bg: COLORS.accentSoft, text: COLORS.accent },
  warn: { bg: COLORS.warnSoft, text: COLORS.warn },
  neutral: { bg: COLORS.subtle, text: COLORS.inkSecondary }
};

export function Badge({ children, tone = 'neutral', style }) {
  const palette = TONES[tone] || TONES.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      <Text style={[styles.label, { color: palette.text }]} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start'
  },
  label: {
    fontSize: 11,
    fontWeight: '400'
  }
});
