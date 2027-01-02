import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, font } from '../theme';

// Thought cloud: scalloped bumps on the top and bottom, with two small circles trailing down toward the person.
const CLOUD_PATH =
  'M30 60 A14 14 0 0 1 26 33 A18 18 0 0 1 56 20 A22 22 0 0 1 98 22 A16 16 0 0 1 114 42 A12 12 0 0 1 104 60 ' +
  'A12 12 0 0 1 84 62 A18 18 0 0 1 50 62 A12 12 0 0 1 30 60 Z';

export function MoodBubble({ mood, style }: { mood: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.wrap, style]} accessibilityLabel={`Mood: ${mood}`}>
      <View style={styles.cloud}>
        <Svg width={144} height={104} viewBox="8 -4 116 84">
          <Path d={CLOUD_PATH} fill={colors.surface} stroke={colors.primary} strokeWidth={1.2} />
        </Svg>
        <View style={styles.label}>
          <Text style={styles.text}>{mood}</Text>
        </View>
      </View>
      <View style={styles.trail}>
        <View style={styles.dotLarge} />
        <View style={styles.dotSmall} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-end' },
  cloud: { width: 144, height: 104 },
  label: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: font.caption, color: colors.primary, fontWeight: '500', textAlign: 'center', maxWidth: 96 },
  trail: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', marginLeft: 14, marginTop: 2 },
  dotLarge: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  dotSmall: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
});
