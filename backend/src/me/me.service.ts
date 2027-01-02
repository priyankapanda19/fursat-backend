import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MoodDto, PreferencesDto, ProfileUpdateDto } from './me.dto';

export const MOOD_MINUTES = 60;

export type Coordinates = { latitude: number; longitude: number };

@Injectable()
export class MeService {
  constructor(private readonly prisma: PrismaService) {}

  // Returns only the signed-in user's own data. Location is never returned, and neither is the password hash.
  async getOwnAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        profile: {
          select: { name: true, birthDate: true, gender: true, bio: true, interests: true, relationshipGoal: true, lifestyle: true, mood: true, moodExpiresAt: true, photoMime: true },
        },
        preferences: { select: { interestedIn: true, minAge: true, maxAge: true, maxDistanceKm: true } },
      },
    });
    if (!user) throw new NotFoundException();
    const { profile, ...rest } = user;
    const { photoMime, ...profileFields } = profile ?? { photoMime: null };
    return { ...rest, profile: profile ? { ...profileFields, photoUrl: photoMime ? `/users/${userId}/photo` : null } : null };
  }

  async updateProfile(userId: string, dto: ProfileUpdateDto) {
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.bio !== undefined) data.bio = dto.bio.trim() || null;
    if (dto.interests !== undefined) data.interests = dto.interests.map((i) => i.trim()).filter(Boolean);
    if (dto.gender !== undefined) data.gender = dto.gender;
    if (dto.relationshipGoal !== undefined) data.relationshipGoal = dto.relationshipGoal || null;
    if (dto.lifestyle !== undefined) data.lifestyle = dto.lifestyle || null;
    await this.prisma.profile.update({ where: { userId }, data });
  }

  // A mood is shown to others for one hour, then discovery stops showing it.
  async setPhoto(userId: string, photo: Buffer, mime: string) {
    await this.prisma.profile.update({ where: { userId }, data: { photo: new Uint8Array(photo), photoMime: mime } });
  }

  async setMood(userId: string, dto: MoodDto) {
    const expires = new Date(Date.now() + MOOD_MINUTES * 60 * 1000);
    await this.prisma.profile.update({ where: { userId }, data: { mood: dto.mood, moodExpiresAt: expires } });
  }

  async clearMood(userId: string) {
    await this.prisma.profile.update({ where: { userId }, data: { mood: null, moodExpiresAt: null } });
  }

  async updatePreferences(userId: string, dto: PreferencesDto) {
    if (dto.minAge > dto.maxAge) throw new BadRequestException('Minimum age cannot be more than maximum age.');
    await this.prisma.preferences.upsert({
      where: { userId },
      create: { userId, interestedIn: dto.interestedIn ?? null, minAge: dto.minAge, maxAge: dto.maxAge, maxDistanceKm: dto.maxDistanceKm },
      update: { interestedIn: dto.interestedIn ?? null, minAge: dto.minAge, maxAge: dto.maxAge, maxDistanceKm: dto.maxDistanceKm },
    });
  }

  // Hides the profile and signs out everywhere. The account can come back later.
  async deactivate(userId: string): Promise<void> {
    await this.endAccountAccess(userId, 'deactivated');
  }

  // Starts the 7-day grace period. The account is signed out and blocked from sign-in.
  // The deletion job that removes data after the grace period is not built yet.
  async requestDeletion(userId: string): Promise<void> {
    await this.endAccountAccess(userId, 'pending_deletion');
  }

  private async endAccountAccess(userId: string, status: 'deactivated' | 'pending_deletion'): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { status } }),
      this.prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
  }

  // Stored privately. Only the discovery service reads it, and only to calculate rounded distances.
  async updateLocation(userId: string, { latitude, longitude }: Coordinates): Promise<void> {
    await this.prisma.profile.update({
      where: { userId },
      data: { latitude, longitude, locationUpdatedAt: new Date() },
    });
  }
}
