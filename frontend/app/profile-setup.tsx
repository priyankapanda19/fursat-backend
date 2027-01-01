import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '../src/components/Button';
import { Input } from '../src/components/Input';
import { colors, font, radius, space } from '../src/theme';

const INTERESTS = ['Travel', 'Music', 'Books', 'Hiking', 'Coffee', 'Tea', 'Film', 'Cooking', 'Running', 'Design'];
const GOALS = ['Something casual', 'Dating', 'Serious relationship', 'Not sure yet'];

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export default function ProfileSetupScreen() {
  const [bio, setBio] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [goal, setGoal] = useState<string | null>(null);
  const [minAge, setMinAge] = useState('21');
  const [maxAge, setMaxAge] = useState('35');
  const [maxKm, setMaxKm] = useState('10');

  function toggle(item: string) {
    setPicked((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.photoSlot}>
        <Text style={styles.photoText}>Add photos</Text>
        <Text style={styles.photoHint}>Photos are checked by our team before they show to others.</Text>
      </View>

      <Input label="Bio" value={bio} onChangeText={setBio} multiline placeholder="A few lines about you" />

      <Text style={styles.section}>Interests</Text>
      <View style={styles.row}>
        {INTERESTS.map((i) => (
          <Chip key={i} label={i} selected={picked.includes(i)} onPress={() => toggle(i)} />
        ))}
      </View>

      <Text style={styles.section}>What are you looking for?</Text>
      <View style={styles.row}>
        {GOALS.map((g) => (
          <Chip key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} />
        ))}
      </View>

      <Text style={styles.section}>Who you want to see</Text>
      <View style={styles.threeCol}>
        <View style={styles.flex}>
          <Input label="Min age" value={minAge} onChangeText={setMinAge} keyboardType="number-pad" />
        </View>
        <View style={styles.flex}>
          <Input label="Max age" value={maxAge} onChangeText={setMaxAge} keyboardType="number-pad" />
        </View>
        <View style={styles.flex}>
          <Input label="Max km" value={maxKm} onChangeText={setMaxKm} keyboardType="number-pad" />
        </View>
      </View>

      <Button label="Save and continue" onPress={() => router.replace('/(tabs)')} style={{ marginTop: space.md }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.xl, gap: space.md, paddingBottom: space.xl * 2 },
  photoSlot: {
    height: 140,
    borderRadius: radius.lg,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    padding: space.lg,
  },
  photoText: { fontSize: font.title, color: colors.primary, fontWeight: '500' },
  photoHint: { fontSize: font.caption, color: colors.textSecondary, textAlign: 'center' },
  section: { fontSize: font.body, fontWeight: '500', color: colors.textPrimary, marginTop: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  threeCol: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: font.caption, color: colors.textPrimary },
  chipTextSelected: { color: colors.onPrimary },
});
