import React, { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { chatByMatch, ChatMessage, matches } from '../../src/mockData';
import { colors, font, radius, space } from '../../src/theme';

const MAX_LENGTH = 1000;

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const match = matches.find((m) => m.id === id);
  const [messages, setMessages] = useState<ChatMessage[]>(chatByMatch[id ?? ''] ?? []);
  const [draft, setDraft] = useState('');

  function send() {
    const text = draft.trim();
    if (!text) return;
    // Mock only. The real call goes through the socket (message:send) with a client_id.
    setMessages((m) => [...m, { id: `local-${Date.now()}`, fromMe: true, text, time: 'now' }]);
    setDraft('');
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: match?.name ?? 'Chat' }} />

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.fromMe ? styles.mine : styles.theirs]}>
            <Text style={[styles.bubbleText, item.fromMe && styles.mineText]}>{item.text}</Text>
            <Text style={[styles.time, item.fromMe && styles.mineTime]}>{item.time}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Say hello. You matched, so you can chat.</Text>}
      />

      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={(t) => setDraft(t.slice(0, MAX_LENGTH))}
          placeholder="Message"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
          accessibilityLabel="Message"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          onPress={send}
          disabled={!draft.trim()}
          style={[styles.send, !draft.trim() && styles.sendDisabled]}
        >
          <Ionicons name="send" size={18} color={colors.onPrimary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: space.lg, gap: space.sm, flexGrow: 1, justifyContent: 'flex-end' },
  bubble: { maxWidth: '80%', borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, gap: 2 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  bubbleText: { fontSize: font.body, color: colors.textPrimary },
  mineText: { color: colors.onPrimary },
  time: { fontSize: 11, color: colors.textMuted, alignSelf: 'flex-end' },
  mineTime: { color: colors.tint },
  empty: { textAlign: 'center', color: colors.textSecondary, padding: space.xl },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    padding: space.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    fontSize: font.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  send: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.4 },
});
