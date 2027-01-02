import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius, space } from '../theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export function Input({ label, error, secureTextEntry, ...rest }: Props) {
  // Password fields get an eye button that shows or hides the typed text.
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          style={[styles.input, secureTextEntry ? styles.inputWithEye : null, error ? styles.inputError : null]}
          secureTextEntry={secureTextEntry ? !visible : false}
          {...rest}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            onPress={() => setVisible((v) => !v)}
            style={styles.eye}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  box: { position: 'relative' },
  eye: { position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center', paddingHorizontal: space.md },
  inputWithEye: { paddingRight: 48 },
  label: { fontSize: font.caption, color: colors.textSecondary },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
    fontSize: font.body,
    color: colors.textPrimary,
  },
  inputError: { borderColor: colors.danger },
  error: { fontSize: font.caption, color: colors.danger },
});
