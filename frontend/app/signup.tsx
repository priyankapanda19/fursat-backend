import React, { useState } from 'react';
import { ScrollView, StyleSheet, Pressable, Text, View } from 'react-native';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { signup } from '../src/api/auth';
import { ApiError } from '../src/api/client';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/Button';
import { Input } from '../src/components/Input';
import { colors, font, radius, space } from '../src/theme';

function ageFrom(dob: string): number | null {
  // Expects YYYY-MM-DD. Returns null if the date is not valid.
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return null;
  const birth = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Enter your name.';
    if (!email.includes('@')) next.email = 'Enter a valid email address.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    const age = ageFrom(dob);
    if (age === null) next.dob = 'Use the format YYYY-MM-DD.';
    else if (age < 18) next.dob = 'You must be 18 or older to use Fursat.';
    if (!agreed) next.agreed = 'Please accept the Terms and Privacy Policy.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleCreate() {
    if (!validate()) return;
    setBusy(true);
    try {
      const res = await signup({
        name: name.trim(),
        email: email.trim(),
        password,
        dateOfBirth: dob,
        phone: phone.trim() || undefined,
      });
      Alert.alert('Check your email', res.message, [{ text: 'OK', onPress: () => router.replace('/login') }]);
    } catch (err) {
      // The API returns the same reply for existing emails, so this only shows form or network problems.
      const message = err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
      Alert.alert('Could not create account', message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Input label="Full name" value={name} onChangeText={setName} error={errors.name} placeholder="Your name" />
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        error={errors.email}
        placeholder="you@example.com"
      />
      <Input
        label="Phone number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="Stored now, verified later"
      />
      <Input
        label="Date of birth"
        value={dob}
        onChangeText={setDob}
        placeholder="YYYY-MM-DD"
        error={errors.dob}
      />
      <Input
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        error={errors.password}
        placeholder="At least 8 characters"
      />

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
        onPress={() => setAgreed((v) => !v)}
        style={styles.checkRow}
      >
        <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={22} color={colors.primary} />
        <Text style={styles.checkText}>I am 18 or older and accept the Terms and Privacy Policy.</Text>
      </Pressable>
      {errors.agreed ? <Text style={styles.error}>{errors.agreed}</Text> : null}

      <Button label={busy ? "Creating account..." : "Create account"} onPress={handleCreate} style={{ marginTop: space.md }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.xl, gap: space.md },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
  },
  checkText: { flex: 1, fontSize: font.caption, color: colors.textSecondary },
  error: { fontSize: font.caption, color: colors.danger },
});
