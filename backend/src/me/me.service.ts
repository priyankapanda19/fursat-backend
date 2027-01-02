import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PreferencesDto, ProfileUpdateDto } from './me.dto';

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
          select: { name: true, birthDate: true, bio: true, interests: true, relationshipGoal: true, lifestyle: true, mood: true, moodExpiresAt: true },
        },
        preferences: { select: { interestedIn: true, minAge: true, maxAge: true, maxDistanceKm: true } },
      },
    });
    if (!user) throw new NotFoundException();
    return user;
  }

  async updateProfile(userId: string, dto: ProfileUpdateDto) {
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.bio !== undefined) data.bio = dto.bio.trim() || null;
    if (dto.interests !== undefined) data.interests = dto.interests.map((i) => i.trim()).filter(Boolean);
    if (dto.relationshipGoal !== undefined) data.relationshipGoal = dto.relationshipGoal || null;
    if (dto.lifestyle !== undefined) data.lifestyle = dto.lifestyle || null;
    await this.prisma.profile.update({ where: { userId }, data });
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
