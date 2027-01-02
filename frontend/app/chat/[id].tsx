import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ChatMessage, listMessages, sendMessage } from '../../src/api/chat';
import { ApiError } from '../../src/api/client';
import { colors, font, radius, space } from '../../src/theme';

const POLL_MS = 5000;

function errorText(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Could not reach Fursat. Check your connection and try again.';
}

export default function ChatScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setMessages(await listMessages(id));
      setNotice(undefined);
    } catch (err) {
      setNotice(errorText(err));
    }
  }, [id]);

  // Checks for new messages every few seconds. Live delivery needs the realtime service, which is not built yet.
  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  async function handleSend() {
    const text = draft.trim();
    if (!text || busy || !id) return;
    setBusy(true);
    setNotice(undefined);
    try {
      const sent = await sendMessage(id, text);
      setMessages((m) => [...m, sent]);
      setDraft('');
    } catch (err) {
      setNotice(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: name ?? 'Chat' }} />

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={<Text style={styles.empty}>Say hello to start the conversation.</Text>}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.fromMe ? styles.mine : styles.theirs]}>
            <Text style={item.fromMe ? styles.mineText : styles.theirsText}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Write a message"
          placeholderTextColor={colors.textMuted}
          maxLength={1000}
          multiline
          accessibilityLabel="Message"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send"
          onPress={handleSend}
          disabled={!draft.trim() || busy}
          style={[styles.send, (!draft.trim() || busy) && styles.disabled]}
        >
          <Ionicons name="send" size={18} color={colors.onPrimary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  notice: { fontSize: font.caption, color: colors.danger, padding: space.md },
  list: { padding: space.md, gap: space.sm, flexGrow: 1 },
  empty: { fontSize: font.body, color: colors.textSecondary, textAlign: 'center', marginTop: space.xl },
  bubble: { maxWidth: '80%', padding: space.md, borderRadius: radius.md },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  mineText: { fontSize: font.body, color: colors.onPrimary },
  theirsText: { fontSize: font.body, color: colors.textPrimary },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    padding: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    fontSize: font.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
});
