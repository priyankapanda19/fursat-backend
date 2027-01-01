import React, { useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ProfileCard } from '../../src/components/ProfileCard';
import { Button } from '../../src/components/Button';
import { profiles } from '../../src/mockData';
import { colors, font, radius, space } from '../../src/theme';

export default function DiscoverScreen() {
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]);

  const current = profiles[index];

  function next() {
    // Mock only. The real call goes to POST /swipes with action like or pass.
    if (!current) return;
    setHistory((h) => [...h, index]);
    setIndex((i) => i + 1);
  }

  function undo() {
    // Mock only. The real call goes to POST /swipes/undo. Only the last swipe can be undone.
    const last = history[history.length - 1];
    if (last === undefined) return;
    setHistory((h) => h.slice(0, -1));
    setIndex(last);
  }

  function restart() {
    setIndex(0);
    setHistory([]);
  }

  return (
    <View style={styles.screen}>
      <View style={styles.deck}>
        {current ? (
          <ProfileCard profile={current} />
        ) : (
          <View style={styles.empty}>
            <Ionicons name="sparkles-outline" size={36} color={colors.primary} />
            <Text style={styles.emptyTitle}>No more profiles nearby</Text>
            <Text style={styles.emptyText}>Try again later or widen your distance in settings.</Text>
            <Button label="Start again" variant="secondary" onPress={restart} style={{ alignSelf: 'stretch' }} />
          </View>
        )}
      </View>

      {current ? (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pass"
            onPress={next}
            style={[styles.circle, styles.circleLight]}
          >
            <Ionicons name="close" size={28} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Undo last swipe"
            onPress={undo}
            disabled={history.length === 0}
            style={[styles.circleSmall, styles.circleLight, history.length === 0 && styles.disabled]}
          >
            <Ionicons name="arrow-undo-outline" size={20} color={colors.primary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Like"
            onPress={next}
            style={[styles.circle, styles.circleAccent]}
          >
            <Ionicons name="heart" size={28} color={colors.surface} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: space.lg, gap: space.md },
  heading: { fontSize: font.heading, fontWeight: '500', color: colors.primary },
  deck: { flex: 1 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    padding: space.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: { fontSize: font.title, fontWeight: '500', color: colors.textPrimary },
  emptyText: { fontSize: font.body, color: colors.textSecondary, textAlign: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingVertical: space.sm },
  circle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  circleSmall: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  circleLight: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  circleAccent: { backgroundColor: colors.accent },
  disabled: { opacity: 0.4 },
});
