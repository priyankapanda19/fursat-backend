import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { logout } from '../src/api/auth';
import { deactivateAccount, deleteAccount } from '../src/api/account';
import { ApiError } from '../src/api/client';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius, space } from '../src/theme';

type RowProps = {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  danger?: boolean;
};

function Row({ label, icon, onPress, danger }: RowProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.primary} />
      <Text style={[styles.rowText, danger && { color: colors.danger }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  // Alert does not show on the web, so destructive actions need a second tap on the same row.
  const [armed, setArmed] = useState<'deactivate' | 'delete' | null>(null);
  const [notice, setNotice] = useState<string | undefined>();

  function errorText(err: unknown): string {
    return err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
  }

  async function runAccountAction(kind: 'deactivate' | 'delete') {
    if (armed !== kind) {
      setArmed(kind);
      setNotice(undefined);
      return;
    }
    setArmed(null);
    try {
      if (kind === 'deactivate') {
        await deactivateAccount();
        await logout();
        router.replace('/login');
      } else {
        await deleteAccount();
        await logout();
        router.replace('/login');
      }
    } catch (err) {
      setNotice(errorText(err));
    }
  }

  // Mock actions only. Each one will call its API endpoint later.
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <View style={styles.group}>
        <Row label="Edit profile" icon="person-outline" onPress={() => router.push('/profile-setup')} />
        <Row label="Discovery preferences" icon="options-outline" onPress={() => router.push('/profile-setup')} />
        <Row label="Verification" icon="shield-checkmark-outline" onPress={() => setNotice('Selfie verification is not available yet.')} />
      </View>

      <View style={styles.group}>
        <Row
          label={armed === 'deactivate' ? 'Tap again to deactivate' : 'Deactivate account'}
          icon="pause-circle-outline"
          onPress={() => runAccountAction('deactivate')}
        />
        <Row
          label={armed === 'delete' ? 'Tap again to delete' : 'Delete account'}
          icon="trash-outline"
          danger
          onPress={() => runAccountAction('delete')}
        />
      </View>

      <View style={styles.group}>
        <Row label="Log out" icon="log-out-outline" onPress={async () => { await logout(); router.replace('/login'); }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  notice: { fontSize: font.body, color: colors.textPrimary, backgroundColor: colors.tint, padding: space.md, borderRadius: radius.sm },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.lg },
  group: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowText: { flex: 1, fontSize: font.body, color: colors.textPrimary },
});
