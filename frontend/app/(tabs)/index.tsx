import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ProfileCard } from '../../src/components/ProfileCard';
import { Button } from '../../src/components/Button';
import { Profile } from '../../src/mockData';
import { ApiError } from '../../src/api/client';
import { Candidate, getDiscovery, swipe, undoSwipe } from '../../src/api/discovery';
import { shareLocation } from '../../src/api/location';
import { colors, font, radius, space } from '../../src/theme';

type LastSwipe = { profile: Candidate; action: 'like' | 'pass' };

function toCard(c: Candidate): Profile {
  const initials = c.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  return {
    id: c.id,
    name: c.name,
    age: c.age,
    distance: c.distance,
    bio: c.bio ?? '',
    interests: c.interests,
    mood: c.mood ?? undefined,
    photoUrl: c.photoUrl,
    initials,
  };
}

function errorText(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
}

export default function DiscoverScreen() {
  const [deck, setDeck] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | undefined>();
  const [last, setLast] = useState<LastSwipe | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(undefined);
    setFailed(false);
    try {
      // Do not wait forever for a permission prompt: after 8 seconds, show what we have.
      const location = await Promise.race([
        shareLocation(),
        new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 8000)),
      ]);
      if (location === 'denied') {
        setNotice('Allow location so we can show people near you.');
      } else if (location === 'timeout') {
        setNotice('Waiting for your location. Allow location access in the browser, then tap Refresh.');
      }
      const res = await getDiscovery();
      setDeck(res.profiles);
    } catch (err) {
      setNotice(errorText(err));
      setFailed(true);
      setDeck([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(action: 'like' | 'pass') {
    const current = deck[0];
    if (!current || busy) return;
    setBusy(true);
    setNotice(undefined);
    try {
      const res = await swipe(current.id, action);
      setDeck((d) => d.slice(1));
      setLast({ profile: current, action });
      if (res.matched) setNotice(`It's a match with ${current.name}! See it in Matches.`);
    } catch (err) {
      setNotice(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    if (!last || busy) return;
    setBusy(true);
    try {
      await undoSwipe();
      setDeck((d) => [last.profile, ...d]);
      setLast(null);
      setNotice(undefined);
    } catch (err) {
      setNotice(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const current = deck[0];

  return (
    <View style={styles.screen}>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <View style={styles.deck}>
        {current ? (
          <ProfileCard profile={toCard(current)} />
        ) : loading ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Finding people near you...</Text>
          </View>
        ) : failed ? (
          <View style={styles.empty}>
            <Ionicons name="location-outline" size={36} color={colors.primary} />
            <Text style={styles.emptyText}>We need your location to find people near you.</Text>
            <Button label="Try again" variant="secondary" onPress={load} style={{ alignSelf: 'stretch' }} />
          </View>
        ) : (
          <View style={styles.empty}>
            <Ionicons name="sparkles-outline" size={36} color={colors.primary} />
            <Text style={styles.emptyTitle}>No more profiles nearby</Text>
            <Text style={styles.emptyText}>Check back later. New people join every day.</Text>
            <Button label="Refresh" variant="secondary" onPress={load} style={{ alignSelf: 'stretch' }} />
          </View>
        )}
      </View>

      {current ? (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pass"
            onPress={() => decide('pass')}
            disabled={busy}
            style={[styles.circle, styles.circleLight]}
          >
            <Ionicons name="close" size={28} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Undo last swipe"
            onPress={undo}
            disabled={!last || busy}
            style={[styles.circleSmall, styles.circleLight, !last && styles.disabled]}
          >
            <Ionicons name="arrow-undo-outline" size={20} color={colors.primary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Like"
            onPress={() => decide('like')}
            disabled={busy}
            style={[styles.circle, styles.circleAccent]}
          >
            <Ionicons name="heart" size={28} color={colors.surface} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: space.lg, gap: space.md },
  notice: { fontSize: font.body, color: colors.textPrimary, backgroundColor: colors.tint, padding: space.md, borderRadius: radius.sm },
  deck: { flex: 1 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    padding: space.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: { fontSize: font.title, fontWeight: '500', color: colors.textPrimary },
  emptyText: { fontSize: font.body, color: colors.textSecondary, textAlign: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingVertical: space.sm },
  circle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  circleSmall: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  circleLight: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  circleAccent: { backgroundColor: colors.accent },
  disabled: { opacity: 0.4 },
});
