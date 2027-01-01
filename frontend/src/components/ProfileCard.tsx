import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, space } from '../theme';
import { Profile } from '../mockData';

export function ProfileCard({ profile }: { profile: Profile }) {
  return (
    <View style={styles.card} accessibilityLabel={`${profile.name}, ${profile.age}, ${profile.distance}`}>
      <View style={styles.photo}>
        <Text style={styles.initials}>{profile.initials}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.name}>
          {profile.name}, {profile.age}
        </Text>
        <Text style={styles.distance}>{profile.distance}</Text>
        {profile.mood ? <Text style={styles.mood}>{profile.mood}</Text> : null}
        <Text style={styles.bio}>{profile.bio}</Text>
        <View style={styles.chips}>
          {profile.interests.map((i) => (
            <Text key={i} style={styles.chip}>
              {i}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  photo: {
    flex: 1,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontSize: 56, fontWeight: '500', color: colors.primary },
  body: { padding: space.lg, gap: space.xs },
  name: { fontSize: font.title, fontWeight: '500', color: colors.textPrimary },
  distance: { fontSize: font.caption, color: colors.textSecondary },
  mood: {
    alignSelf: 'flex-start',
    marginTop: space.xs,
    backgroundColor: colors.tint,
    color: colors.primary,
    fontSize: font.caption,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  bio: { fontSize: font.body, color: colors.textPrimary, marginTop: space.xs, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  chip: {
    fontSize: font.caption,
    color: colors.primary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    overflow: 'hidden',
  },
});
