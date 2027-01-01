import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { currentUser } from '../../src/mockData';
import { colors, font, radius, space } from '../../src/theme';

export default function ProfileScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{currentUser.initials}</Text>
        </View>
        <Text style={styles.name}>
          {currentUser.name}, {currentUser.age}
        </Text>
        <Text style={styles.bio}>{currentUser.bio}</Text>
        <View style={styles.chips}>
          {currentUser.interests.map((i) => (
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
