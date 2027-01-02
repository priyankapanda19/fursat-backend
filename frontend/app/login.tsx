import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { login, requestPasswordReset, resendVerification } from '../src/api/auth';
import { ApiError } from '../src/api/client';
import { Button } from '../src/components/Button';
import { Input } from '../src/components/Input';
import { colors, font, space } from '../src/theme';

// Turns API error codes into messages a person can act on.
function loginMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'email_not_verified') return 'Verify your email first. Check your inbox for the link.';
    if (err.code === 'account_locked') return 'Too many attempts. Try again in a few minutes.';
    if (err.code === 'account_banned') return 'This account is not available.';
    if (err.code === 'account_deactivated') return 'This account is deactivated. Reactivation is coming soon.';
    if (err.status === 401) return 'Invalid email or password.';
    if (err.status === 429) return 'Too many attempts. Try again in a few minutes.';
    return err.message;
  }
  return 'Could not reach Fursat. Check your connection and try again.';
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();

  async function handleSignIn() {
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError(undefined);
    setNotice(undefined);
    setNeedsVerification(false);
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(loginMessage(err));
      setNeedsVerification(err instanceof ApiError && err.code === 'email_not_verified');
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    setNotice(undefined);
    if (!email.includes('@')) {
      setNotice('Enter your email above, then tap Forgot password again.');
      return;
    }
    try {
      const res = await requestPasswordReset(email.trim());
      setNotice(res.message);
    } catch {
      setNotice('Could not send the link. Check your connection and try again.');
    }
  }

  async function handleResend() {
    setNotice(undefined);
    try {
      const res = await resendVerification(email.trim());
      setNotice(res.message);
    } catch {
      setNotice('Could not send the link. Check your connection and try again.');
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>fursat</Text>
        <Text style={styles.subtitle}>Sign in to continue</Text>

        <View style={styles.form}>
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholder="At least 8 characters"
            error={error}
          />
          <Button label={busy ? 'Signing in...' : 'Sign in'} onPress={handleSignIn} />
          {needsVerification ? (
            <Button label="Resend verification email" variant="secondary" onPress={handleResend} />
          ) : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          <Button
            label="Forgot password?"
            variant="secondary"
            onPress={handleForgotPassword}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>New to Fursat?</Text>
          <Text style={styles.link} onPress={() => router.push('/signup')} accessibilityRole="link">
            Create an account
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: space.xl, gap: space.md },
  logo: { fontSize: 40, fontWeight: '500', color: colors.primary, textAlign: 'center' },
  subtitle: { fontSize: font.body, color: colors.textSecondary, textAlign: 'center', marginBottom: space.lg },
  form: { gap: space.md },
  footer: { alignItems: 'center', marginTop: space.xl, gap: space.xs },
  footerText: { fontSize: font.body, color: colors.textSecondary },
  link: { fontSize: font.body, color: colors.primary, fontWeight: '500' },
  notice: { fontSize: font.body, color: colors.textPrimary, textAlign: 'center' },
});
