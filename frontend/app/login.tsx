import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '../src/components/Button';
import { Input } from '../src/components/Input';
import { colors, font, space } from '../src/theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();

  function handleSignIn() {
    // Mock check only. The real call goes to POST /auth/login.
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError(undefined);
    router.replace('/(tabs)');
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
          <Button label="Sign in" onPress={handleSignIn} />
          <Button
            label="Forgot password?"
            variant="secondary"
            onPress={() => Alert.alert('Reset password', 'Reset emails will be available once the backend is connected.')}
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
});
