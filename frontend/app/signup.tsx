import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { signup } from '../src/api/auth';
import { readDeviceLocation } from '../src/api/location';
import { ApiError } from '../src/api/client';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../src/components/Button';
import { Input } from '../src/components/Input';
import { colors, font, radius, space } from '../src/theme';

// Phone: optional. The country code is picked from the list; the number is typed as digits.
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;
const COUNTRY_CODES = [
  { label: 'India', iso: 'IN', code: '+91' },
  { label: 'United States', iso: 'US', code: '+1' },
  { label: 'United Kingdom', iso: 'GB', code: '+44' },
  { label: 'United Arab Emirates', iso: 'AE', code: '+971' },
  { label: 'Singapore', iso: 'SG', code: '+65' },
  { label: 'Australia', iso: 'AU', code: '+61' },
  { label: 'Canada', iso: 'CA', code: '+1' },
  { label: 'Germany', iso: 'DE', code: '+49' },
];
function normalizePhone(value: string): string {
  return value.replace(/[\s\-()]/g, '');
}

// Bangalore areas for the location picker. Coordinates are approximate area centres.
const BLR_AREAS: { label: string; latitude: number; longitude: number }[] = [
  { label: 'Koramangala', latitude: 12.9352, longitude: 77.6245 },
  { label: 'Indiranagar', latitude: 12.9719, longitude: 77.6412 },
  { label: 'Jayanagar', latitude: 12.925, longitude: 77.5938 },
  { label: 'JP Nagar', latitude: 12.9063, longitude: 77.5857 },
  { label: 'BTM Layout', latitude: 12.9166, longitude: 77.6101 },
  { label: 'HSR Layout', latitude: 12.9116, longitude: 77.6389 },
  { label: 'Marathahalli', latitude: 12.9591, longitude: 77.6974 },
  { label: 'Whitefield', latitude: 12.9698, longitude: 77.75 },
  { label: 'Sarjapur Road', latitude: 12.9102, longitude: 77.6872 },
  { label: 'Electronic City', latitude: 12.8456, longitude: 77.6603 },
  { label: 'MG Road', latitude: 12.9756, longitude: 77.6068 },
  { label: 'Rajajinagar', latitude: 12.991, longitude: 77.5525 },
  { label: 'Malleshwaram', latitude: 13.0035, longitude: 77.5647 },
  { label: 'Basavanagudi', latitude: 12.9422, longitude: 77.5735 },
  { label: 'Hebbal', latitude: 13.0358, longitude: 77.597 },
  { label: 'Yelahanka', latitude: 13.1007, longitude: 77.5963 },
];

const GENDER_OPTIONS: { label: string; value: 'woman' | 'man' | 'other' }[] = [
  { label: 'Woman', value: 'woman' },
  { label: 'Man', value: 'man' },
  { label: 'Other', value: 'other' },
];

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
  const [countryCode, setCountryCode] = useState('+91');
  const [countryIso, setCountryIso] = useState('IN');
  const [countryOpen, setCountryOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<'woman' | 'man' | 'other' | null>(null);
  const [areaIndex, setAreaIndex] = useState<number | null>(null);
  const [areaOpen, setAreaOpen] = useState(false);
  // A point pinned on the map. Choosing an area clears it, and pinning clears the area.
  const [pinned, setPinned] = useState<{ latitude: number; longitude: number } | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    function onMessage(e: MessageEvent) {
      const d = e.data as { type?: string; latitude?: number; longitude?: number } | null;
      if (d && d.type === 'fursat-location' && typeof d.latitude === 'number' && typeof d.longitude === 'number') {
        setPinned({ latitude: d.latitude, longitude: d.longitude });
        setAreaIndex(null);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  // Alert.alert does not show on the web, so messages are shown on the screen.
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Enter your name.';
    if (!email.includes('@')) next.email = 'Enter a valid email address.';
    if (!gender) next.gender = 'Choose how you identify.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    const age = ageFrom(dob);
    if (age === null) next.dob = 'Use the format YYYY-MM-DD.';
    else if (age < 18) next.dob = 'You must be 18 or older to use Fursat.';
    const digits = phone.replace(/\D/g, '');
    if (digits && !PHONE_PATTERN.test(countryCode + digits)) {
      next.phone = 'Enter a valid mobile number (digits only).';
    }
    if (!agreed) next.agreed = 'Please accept the Terms and Privacy Policy.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleCreate() {
    setNotice(null);
    if (!validate()) return;
    setBusy(true);
    try {
      // The chosen area wins. Otherwise use the device location (GPS, then the IP fallback). Signup works without either.
      const picked = areaIndex !== null ? BLR_AREAS[areaIndex] : null;
      const coords = pinned
        ? pinned
        : picked
          ? { latitude: picked.latitude, longitude: picked.longitude }
          : await readDeviceLocation();
      const res = await signup({
        ...(coords ?? {}),
        name: name.trim(),
        email: email.trim(),
        password,
        dateOfBirth: dob,
        gender: gender!,
        phone: phone.replace(/\D/g, '') ? countryCode + phone.replace(/\D/g, '') : undefined,
        countryCode: phone.replace(/\D/g, '') ? countryIso : undefined,
      });
      setNotice({ kind: 'ok', text: res.message });
    } catch (err) {
      // The API returns the same reply for existing emails, so this only shows form or network problems.
      const message = err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
      setNotice({ kind: 'error', text: message });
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
      <Text style={styles.label}>Mobile number (optional)</Text>
      <View style={styles.phoneRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Country code"
          onPress={() => setCountryOpen((v) => !v)}
          style={styles.countryBox}
        >
          <Text style={styles.countryText}>{countryCode}</Text>
          <Ionicons name={countryOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} />
        </Pressable>
        <TextInput
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 15))}
          keyboardType="number-pad"
          placeholder="6289331314"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Mobile number"
          style={[styles.phoneInput, errors.phone ? styles.phoneInputError : null]}
        />
      </View>
      {countryOpen ? (
        <View style={styles.countryList}>
          {COUNTRY_CODES.map((c) => (
            <Pressable
              key={c.label}
              accessibilityRole="button"
              onPress={() => {
                setCountryCode(c.code);
                setCountryIso(c.iso);
                setCountryOpen(false);
              }}
              style={styles.countryItem}
            >
              <Text style={styles.countryItemText}>{c.label} ({c.code})</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {errors.phone ? <Text style={styles.error}>{errors.phone}</Text> : null}
      <Input
        label="Date of birth"
        value={dob}
        onChangeText={setDob}
        placeholder="YYYY-MM-DD"
        error={errors.dob}
      />
      <Text style={styles.label}>Your location in Bangalore (optional)</Text>
      {Platform.OS === 'web'
        ? React.createElement('iframe', {
            title: 'Pick your location on the map',
            src: '/map-picker.html',
            style: { width: '100%', height: 260, border: 0, borderRadius: 12 },
          })
        : null}
      {Platform.OS === 'web' ? (
        <Text style={styles.hint}>
          {pinned ? 'Pinned on the map. Tap the map again to move it.' : 'Tap the map to pin your location, or pick an area below.'}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Area in Bangalore"
        onPress={() => setAreaOpen((v) => !v)}
        style={styles.countryBox}
      >
        <Text style={styles.countryText}>{areaIndex !== null ? BLR_AREAS[areaIndex].label : 'Or choose an area'}</Text>
        <Ionicons name={areaOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} />
      </Pressable>
      {areaOpen ? (
        <View style={styles.countryList}>
          {BLR_AREAS.map((a, i) => (
            <Pressable
              key={a.label}
              accessibilityRole="button"
              onPress={() => {
                setAreaIndex(i);
                setPinned(null);
                setAreaOpen(false);
              }}
              style={styles.countryItem}
            >
              <Text style={styles.countryItemText}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Text style={styles.label}>I am</Text>
      <View style={styles.chips}>
        {GENDER_OPTIONS.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: gender === o.value }}
            onPress={() => setGender(o.value)}
            style={[styles.chip, gender === o.value && styles.chipSelected]}
          >
            <Text style={[styles.chipText, gender === o.value && styles.chipTextSelected]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
      {errors.gender ? <Text style={styles.error}>{errors.gender}</Text> : null}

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

      {notice ? (
        <View style={notice.kind === 'ok' ? styles.okBox : styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={notice.kind === 'ok' ? styles.okText : styles.errorText}>{notice.text}</Text>
          {notice.kind === 'ok' ? (
            <Button label="Go to sign in" variant="secondary" onPress={() => router.replace('/login')} />
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.xl, gap: space.md },
  label: { fontSize: font.caption, color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: colors.surface },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: font.caption, color: colors.primary },
  chipTextSelected: { color: colors.onPrimary },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
  },
  checkText: { flex: 1, fontSize: font.caption, color: colors.textSecondary },
  error: { fontSize: font.caption, color: colors.danger },
  hint: { fontSize: font.caption, color: colors.textSecondary },
  okBox: { padding: space.md, borderRadius: radius.sm, backgroundColor: colors.tint, gap: space.sm },
  okText: { fontSize: font.body, color: colors.textPrimary },
  errorBox: { padding: space.md, borderRadius: radius.sm, backgroundColor: colors.tint, gap: space.sm },
  errorText: { fontSize: font.body, color: colors.danger },
  phoneRow: { flexDirection: 'row', gap: space.sm },
  countryBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  countryText: { fontSize: font.body, color: colors.textPrimary },
  phoneInput: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontSize: font.body,
    color: colors.textPrimary,
  },
  phoneInputError: { borderColor: colors.danger },
  countryList: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface },
  countryItem: { paddingHorizontal: space.md, paddingVertical: space.sm },
  countryItemText: { fontSize: font.body, color: colors.textPrimary },
});
