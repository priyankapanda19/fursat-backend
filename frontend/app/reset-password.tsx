import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { resetPassword } from '../src/api/auth';
import { ApiError } from '../src/api/client';
import { Button } from '../src/components/Button';
import { Input } from '../src/components/Input';
import { colors, font, space } from '../src/theme';

// Opened from the reset email: /reset-password?token=...
export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [done, setDone] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function handleReset() {
    setError(undefined);
    if (!token) {
      setError('This link is incomplete. Open the full link from your email.');
      return;
    }
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await resetPassword(token, password);
      setDone(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Set a new password</Text>
        {done ? (
          <>
            <Text style={styles.message}>{done}</Text>
            <Button label="Go to sign in" onPress={() => router.replace('/login')} />
          </>
        ) : (
          <>
            <Input
              label="New password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
            <Input
              label="Confirm new password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              autoComplete="new-password"
              error={error}
            />
            <Button label={busy ? 'Saving...' : 'Save password'} onPress={handleReset} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: space.xl, gap: space.lg },
  title: { fontSize: font.title, fontWeight: '600', color: colors.primary, textAlign: 'center' },
  message: { fontSize: font.body, color: colors.textPrimary, textAlign: 'center' },
});
