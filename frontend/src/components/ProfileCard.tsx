import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { API_URL } from '../api/config';
import { colors, font, radius, space } from '../theme';
import { Profile } from '../mockData';
import { MoodBubble } from './MoodBubble';
import { ProfilePortrait } from './ProfilePortrait';

export function ProfileCard({ profile }: { profile: Profile }) {
  return (
    <View style={styles.card} accessibilityLabel={`${profile.name}, ${profile.age}, ${profile.distance}`}>
      <View style={styles.photo}>
        <View style={styles.portraitBox}>
          {profile.photoUrl ? (
            <Image source={{ uri: API_URL + profile.photoUrl }} style={styles.photoImage} accessibilityLabel={`Photo of ${profile.name}`} />
          ) : (
            <ProfilePortrait />
          )}
          {profile.mood ? <MoodBubble mood={profile.mood} style={styles.moodNearPortrait} /> : null}
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.name}>
          {profile.name}, {profile.age}
        </Text>
        <Text style={styles.distance}>{profile.distance}</Text>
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
  portraitBox: { width: 150, height: 150 },
  photoImage: { width: 150, height: 150, borderRadius: 75 },
  moodNearPortrait: { position: 'absolute', left: 92, top: -44 },
  body: { padding: space.lg, gap: space.xs },
  name: { fontSize: font.title, fontWeight: '500', color: colors.textPrimary },
  distance: { fontSize: font.caption, color: colors.textSecondary },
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
