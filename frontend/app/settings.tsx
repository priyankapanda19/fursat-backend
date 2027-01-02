import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { logout } from '../src/api/auth';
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
  // Mock actions only. Each one will call its API endpoint later.
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.group}>
        <Row label="Edit profile" icon="person-outline" onPress={() => router.push('/profile-setup')} />
        <Row label="Discovery preferences" icon="options-outline" onPress={() => router.push('/profile-setup')} />
        <Row label="Verification" icon="shield-checkmark-outline" onPress={() => Alert.alert('Verification', 'Selfie check coming soon.')} />
      </View>

      <View style={styles.group}>
        <Row label="Deactivate account" icon="pause-circle-outline" onPress={() => Alert.alert('Deactivate', 'This hides your profile. You can come back anytime.')} />
        <Row label="Delete account" icon="trash-outline" danger onPress={() => Alert.alert('Delete account', 'This removes your data after a 7-day grace period.')} />
      </View>

      <View style={styles.group}>
        <Row label="Log out" icon="log-out-outline" onPress={async () => { await logout(); router.replace('/login'); }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
