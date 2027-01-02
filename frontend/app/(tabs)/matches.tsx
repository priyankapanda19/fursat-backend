import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ApiError } from '../../src/api/client';
import { getMatches, MatchItem, unmatch } from '../../src/api/discovery';
import { colors, font, radius, space } from '../../src/theme';

function initialsOf(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
}

function errorText(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
}

export default function MatchesScreen() {
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | undefined>();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setMatches(await getMatches());
      setNotice(undefined);
    } catch (err) {
      setNotice(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleUnmatch(item: MatchItem) {
    // First tap asks for confirmation, second tap unmatches. Alert does not show on the web.
    if (confirmId !== item.id) {
      setConfirmId(item.id);
      return;
    }
    try {
      await unmatch(item.id);
      setMatches((m) => m.filter((x) => x.id !== item.id));
      setNotice(`You unmatched ${item.user.name}.`);
    } catch (err) {
      setNotice(errorText(err));
    } finally {
      setConfirmId(null);
    }
  }

  return (
    <View style={styles.screen}>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <FlatList
        data={matches}
        keyExtractor={(m) => m.id}
        refreshing={loading}
        onRefresh={load}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initialsOf(item.user.name)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Chat with ${item.user.name}`}
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id, name: item.user.name } })}
              style={styles.flex}
            >
              <Text style={styles.name}>
                {item.user.name}, {item.user.age}
              </Text>
              <Text style={styles.preview}>Tap to chat</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Unmatch ${item.user.name}`}
              onPress={() => handleUnmatch(item)}
              style={styles.unmatch}
            >
              <Text style={styles.unmatchText}>{confirmId === item.id ? 'Tap again' : 'Unmatch'}</Text>
            </Pressable>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={
          loading ? null : <Text style={styles.empty}>No matches yet. Keep swiping in Discover.</Text>
        }
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: space.lg, gap: space.md },
  notice: { fontSize: font.body, color: colors.textPrimary, backgroundColor: colors.tint, padding: space.md, borderRadius: radius.sm },
  list: { gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: font.body, fontWeight: '500', color: colors.primary },
  flex: { flex: 1 },
  name: { fontSize: font.body, fontWeight: '500', color: colors.textPrimary },
  preview: { fontSize: font.caption, color: colors.textSecondary },
  unmatch: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  unmatchText: { fontSize: font.caption, color: colors.danger },
  sep: { height: 1, backgroundColor: colors.border },
  empty: { fontSize: font.body, color: colors.textSecondary, textAlign: 'center', marginTop: space.xl },
});
