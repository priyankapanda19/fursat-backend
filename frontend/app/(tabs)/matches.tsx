import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { matches, MatchPreview } from '../../src/mockData';
import { colors, font, radius, space } from '../../src/theme';

function MatchRow({ item }: { item: MatchPreview }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${item.name}`}
      onPress={() => router.push(`/chat/${item.id}`)}
      style={styles.row}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.initials}</Text>
      </View>
      <View style={styles.flex}>
        <View style={styles.topLine}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.time}>{item.time}</Text>
        </View>
        <Text style={styles.preview} numberOfLines={1}>
          {item.lastMessage}
        </Text>
      </View>
    </Pressable>
  );
}

export default function MatchesScreen() {
  return (
    <View style={styles.screen}>
      <FlatList
        data={matches}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MatchRow item={item} />}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={
          <Text style={styles.empty}>No matches yet. Keep swiping in Discover.</Text>
        }
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: space.lg, gap: space.md },
  heading: { fontSize: font.heading, fontWeight: '500', color: colors.primary },
  list: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primary, fontWeight: '500', fontSize: font.body },
  flex: { flex: 1, gap: 2 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: font.body, fontWeight: '500', color: colors.textPrimary },
  time: { fontSize: font.caption, color: colors.textMuted },
  preview: { fontSize: font.caption, color: colors.textSecondary },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 72 },
  empty: { padding: space.xl, textAlign: 'center', color: colors.textSecondary, fontSize: font.body },
});
