import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AccountInfo, getAccount } from '../src/api/auth';
import { ApiError } from '../src/api/client';
import { MOODS, PreferencesUpdate, ProfileUpdate, clearMood, setMood, updatePreferences, updateProfile } from '../src/api/account';
import { Button } from '../src/components/Button';
import { Input } from '../src/components/Input';
import { colors, font, radius, space } from '../src/theme';

const INTERESTS = ['Travel', 'Music', 'Tea', 'Coffee', 'Books', 'Hiking', 'Movies', 'Cooking', 'Fitness', 'Art'];
const GOALS = ['Long-term', 'Short-term', 'Friendship', 'Not sure yet'];
const IAM = [
  { label: 'Woman', value: 'woman' },
  { label: 'Man', value: 'man' },
  { label: 'Other', value: 'other' },
];
const GENDERS = [
  { label: 'Women', value: 'woman' },
  { label: 'Men', value: 'man' },
  { label: 'Everyone', value: 'everyone' },
];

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

function errorText(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
}

export default function ProfileSetupScreen() {
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<string | null>(null);
  const [mood, setMood_] = useState<string | null>(null);
  const [moodExpires, setMoodExpires] = useState<string | null>(null);
  const [bio, setBio] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [goal, setGoal] = useState<string | null>(null);
  const [interestedIn, setInterestedIn] = useState<string | null>(null);
  const [minAge, setMinAge] = useState('18');
  const [maxAge, setMaxAge] = useState('35');
  const [maxKm, setMaxKm] = useState('25');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getAccount()
      .then((account: AccountInfo | null) => {
        if (!account?.profile) return;
        setName(account.profile.name);
        setGender(account.profile.gender);
        setMood_(account.profile.moodExpiresAt && new Date(account.profile.moodExpiresAt) > new Date() ? account.profile.mood : null);
        setMoodExpires(account.profile.moodExpiresAt);
        setBio(account.profile.bio ?? '');
        setPicked(account.profile.interests ?? []);
        setGoal(account.profile.relationshipGoal);
        if (account.preferences) {
          setInterestedIn(account.preferences.interestedIn);
          setMinAge(String(account.preferences.minAge));
          setMaxAge(String(account.preferences.maxAge));
          setMaxKm(String(account.preferences.maxDistanceKm));
        }
      })
      .catch((err: unknown) => setNotice(errorText(err)))
      .finally(() => setLoading(false));
  }, []);

  async function pickMood(next: string | null) {
    setNotice(undefined);
    try {
      if (next) {
        await setMood(next);
        setMood_(next);
        setMoodExpires(new Date(Date.now() + 60 * 60 * 1000).toISOString());
      } else {
        await clearMood();
        setMood_(null);
        setMoodExpires(null);
      }
    } catch (err) {
      setNotice(errorText(err));
    }
  }

  function moodMinutesLeft(): number | null {
    if (!mood || !moodExpires) return null;
    return Math.max(0, Math.ceil((new Date(moodExpires).getTime() - Date.now()) / 60000));
  }

  function toggle(item: string) {
    setPicked((p) => (p.includes(item) ? p.filter((x) => x !== item) : p.length < 10 ? [...p, item] : p));
  }

  function validate(): PreferencesUpdate | null {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Enter your name.';
    const min = Number(minAge);
    const max = Number(maxAge);
    const km = Number(maxKm);
    if (!Number.isInteger(min) || min < 18 || min > 99) next.minAge = 'Between 18 and 99.';
    if (!Number.isInteger(max) || max < 18 || max > 99) next.maxAge = 'Between 18 and 99.';
    if (!next.minAge && !next.maxAge && min > max) next.maxAge = 'Must be at least the minimum age.';
    if (!Number.isInteger(km) || km < 1 || km > 100) next.maxKm = 'Between 1 and 100 km.';
    setErrors(next);
    if (Object.keys(next).length > 0) return null;
    return { interestedIn: interestedIn ?? undefined, minAge: min, maxAge: max, maxDistanceKm: km };
  }

  async function handleSave() {
    setNotice(undefined);
    const prefs = validate();
    if (!prefs) return;
    const profile: ProfileUpdate = {
      name: name.trim(),
      gender: (gender as ProfileUpdate['gender']) ?? undefined,
      bio: bio.trim(),
      interests: picked,
      relationshipGoal: goal ?? '',
    };
    setBusy(true);
    try {
      await updateProfile(profile);
      await updatePreferences(prefs);
      setNotice('Saved.');
    } catch (err) {
      setNotice(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <View style={styles.screen} />;
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Your profile</Text>
      <Input label="Name" value={name} onChangeText={setName} error={errors.name} placeholder="Your name" />
      <Text style={styles.label}>I am</Text>
      <View style={styles.chips}>
        {IAM.map((g) => (
          <Chip key={g.value} label={g.label} selected={gender === g.value} onPress={() => setGender(g.value)} />
        ))}
      </View>
      <Input
        label="About you"
        value={bio}
        onChangeText={setBio}
        placeholder="A line or two about you"
        multiline
      />

      <Text style={styles.label}>My mood (shown to others for 1 hour)</Text>
      <View style={styles.chips}>
        {MOODS.map((m) => (
          <Chip key={m} label={m} selected={mood === m} onPress={() => pickMood(mood === m ? null : m)} />
        ))}
      </View>
      {mood && moodMinutesLeft() !== null ? (
        <Text style={styles.label}>{`Showing "${mood}" for about ${moodMinutesLeft()} more minutes.`}</Text>
      ) : null}

      <Text style={styles.label}>Interests (up to 10)</Text>
      <View style={styles.chips}>
        {INTERESTS.map((i) => (
          <Chip key={i} label={i} selected={picked.includes(i)} onPress={() => toggle(i)} />
        ))}
      </View>

      <Text style={styles.label}>What are you looking for?</Text>
      <View style={styles.chips}>
        {GOALS.map((g) => (
          <Chip key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} />
        ))}
      </View>

      <Text style={styles.title}>Who you want to see</Text>
      <View style={styles.chips}>
        {GENDERS.map((g) => (
          <Chip key={g.value} label={g.label} selected={interestedIn === g.value} onPress={() => setInterestedIn(g.value)} />
        ))}
      </View>
      <Input label="Minimum age" value={minAge} onChangeText={setMinAge} keyboardType="number-pad" error={errors.minAge} />
      <Input label="Maximum age" value={maxAge} onChangeText={setMaxAge} keyboardType="number-pad" error={errors.maxAge} />
      <Input label="Maximum distance (km)" value={maxKm} onChangeText={setMaxKm} keyboardType="number-pad" error={errors.maxKm} />

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Button label={busy ? 'Saving...' : 'Save'} onPress={handleSave} style={{ marginTop: space.md }} />
      <Button label="Back" variant="secondary" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.xl, gap: space.md },
  title: { fontSize: font.title, fontWeight: '600', color: colors.primary, marginTop: space.md },
  label: { fontSize: font.caption, color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: font.caption, color: colors.primary },
  chipTextSelected: { color: colors.onPrimary },
  notice: { fontSize: font.body, color: colors.textPrimary, backgroundColor: colors.tint, padding: space.md, borderRadius: radius.sm },
});
