import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AccountInfo, getAccount } from '../../src/api/auth';
import { API_URL } from '../../src/api/config';
import { colors, font, radius, space } from '../../src/theme';

function ageFrom(birthDate: string): number {
  const birth = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age -= 1;
  return age;
}

function initialsOf(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
}

export default function ProfileScreen() {
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    getAccount()
      .then(setAccount)
      .catch(() => setLoadError(true));
  }, []);

  if (loadError) {
    return (
      <View style={styles.screen}>
        <Text style={styles.bio}>Could not load your profile. Check your connection and reopen this tab.</Text>
      </View>
    );
  }
  if (!account?.profile) {
    return <View style={styles.screen} />;
  }

  const { profile } = account;
  const age = ageFrom(profile.birthDate);
  const interests = profile.interests ?? [];

  // Shown only while the mood has not expired (one hour after it was set).
  const activeMood = profile.mood && profile.moodExpiresAt && new Date(profile.moodExpiresAt) > new Date()
    ? { mood: profile.mood, minutes: Math.ceil((new Date(profile.moodExpiresAt).getTime() - Date.now()) / 60000) }
    : null;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          {profile.photoUrl ? (
            <Image source={{ uri: API_URL + profile.photoUrl }} style={styles.avatarImage} accessibilityLabel={`Your photo`} />
          ) : (
            <Text style={styles.avatarText}>{initialsOf(profile.name)}</Text>
          )}
        </View>
        <Text style={styles.name}>
          {profile.name}, {age}
        </Text>
        <Text style={styles.bio}>{profile.bio ?? account.email}</Text>
        {activeMood ? (
          <Text style={styles.mood}>
            {`${activeMood.mood} · ${activeMood.minutes} min left`}
          </Text>
        ) : null}
        <View style={styles.chips}>
          {interests.map((i) => (
            <Text key={i} style={styles.chip}>
              {i}
            </Text>
          ))}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/profile-setup')}
        style={styles.editButton}
      >
        <Ionicons name="create-outline" size={18} color={colors.onPrimary} />
        <Text style={styles.editText}>Edit profile</Text>
      </Pressable>

      <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} style={styles.settingsRow}>
        <Ionicons name="settings-outline" size={20} color={colors.primary} />
        <Text style={styles.settingsText}>Settings</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  mood: { alignSelf: 'center', marginTop: space.xs, backgroundColor: colors.tint, color: colors.primary, paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.pill, fontSize: font.caption },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.lg },
  header: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xl,
    alignItems: 'center',
    gap: space.sm,
  },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 32, fontWeight: '500', color: colors.primary },
  avatarImage: { width: 96, height: 96, borderRadius: 48 },
  name: { fontSize: font.title, fontWeight: '500', color: colors.textPrimary, marginTop: space.sm },
  bio: { fontSize: font.body, color: colors.textSecondary, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' },
  chip: {
    fontSize: font.caption,
    color: colors.primary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  editText: { color: colors.onPrimary, fontSize: font.body, fontWeight: '500' },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingsText: { flex: 1, fontSize: font.body, color: colors.textPrimary },
});
