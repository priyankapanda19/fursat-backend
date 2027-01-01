import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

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

  // Stored privately. Only the discovery service reads it, and only to calculate rounded distances.
  async updateLocation(userId: string, { latitude, longitude }: Coordinates): Promise<void> {
    await this.prisma.profile.update({
      where: { userId },
      data: { latitude, longitude, locationUpdatedAt: new Date() },
    });
  }
}
