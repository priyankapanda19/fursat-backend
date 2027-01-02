import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ApiError, apiPost } from '../src/api/client';
import { Button } from '../src/components/Button';
import { colors, font, space } from '../src/theme';

// Opened from the link in the verification email: /verify-email?token=...
export default function VerifyEmailScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [state, setState] = useState<{ status: 'working' | 'done' | 'failed'; message: string }>({
    status: 'working',
    message: 'Verifying your email...',
  });

  useEffect(() => {
    if (!token) {
      setState({ status: 'failed', message: 'This link is incomplete. Open the full link from your email.' });
      return;
    }
    apiPost<{ message: string }>('/auth/verify-email', { token })
      .then((res) => setState({ status: 'done', message: res.message }))
      .catch((err) => {
        const message =
          err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
        setState({ status: 'failed', message });
      });
  }, [token]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Email verification</Text>
      <Text style={state.status === 'failed' ? styles.error : styles.message}>{state.message}</Text>
      {state.status !== 'working' ? (
        <Button label="Go to sign in" onPress={() => router.replace('/login')} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.xl, gap: space.lg, justifyContent: 'center', flexGrow: 1 },
  title: { fontSize: font.title, fontWeight: '600', color: colors.primary, textAlign: 'center' },
  message: { fontSize: font.body, color: colors.textPrimary, textAlign: 'center' },
  error: { fontSize: font.body, color: colors.danger, textAlign: 'center' },
});
