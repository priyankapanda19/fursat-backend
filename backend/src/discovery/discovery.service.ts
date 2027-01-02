import { BadRequestException, Injectable } from '@nestjs/common';
import { ageOn } from '../common/age';
import { PrismaService } from '../prisma/prisma.service';
import { boundingBox, distanceLabel, haversineKm } from './geo';

const DEFAULT_MAX_KM = 25;
const RESULT_LIMIT = 20;

@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async discover(userId: string) {
    const me = await this.prisma.profile.findUnique({
      where: { userId },
      select: { latitude: true, longitude: true },
    });
    if (!me || me.latitude === null || me.longitude === null) {
      throw new BadRequestException({ code: 'location_required', message: 'Turn on location to see people nearby.' });
    }
    const prefs = await this.prisma.preferences.findUnique({ where: { userId } });
    const maxKm = prefs?.maxDistanceKm ?? DEFAULT_MAX_KM;
    const box = boundingBox(me.latitude, me.longitude, maxKm);

    const candidates = await this.prisma.profile.findMany({
      where: {
        userId: { not: userId },
        latitude: { gte: box.minLat, lte: box.maxLat },
        longitude: { gte: box.minLng, lte: box.maxLng },
        user: {
          status: 'active',
          emailVerifiedAt: { not: null },
          // Hide people I already swiped on, and anyone blocked in either direction.
          swipesReceived: { none: { actorId: userId } },
          blocksReceived: { none: { blockerId: userId } },
          blocksMade: { none: { blockedId: userId } },
        },
      },
      select: {
        userId: true,
        name: true,
        birthDate: true,
        bio: true,
        interests: true,
        gender: true,
        mood: true,
        moodExpiresAt: true,
        photoMime: true,
        latitude: true,
        longitude: true,
      },
    });

    const now = new Date();
    const results = candidates
      .map((c) => ({ c, km: haversineKm(me.latitude!, me.longitude!, c.latitude!, c.longitude!) }))
      .filter(({ c, km }) => {
        if (km > maxKm) return false;
        if (prefs?.interestedIn && c.gender !== prefs.interestedIn) return false;
        const age = ageOn(c.birthDate.toISOString().slice(0, 10));
        if (age === null) return false;
        return age >= (prefs?.minAge ?? 18) && age <= (prefs?.maxAge ?? 99);
      })
      .sort((a, b) => a.km - b.km)
      .slice(0, RESULT_LIMIT)
      .map(({ c, km }) => ({
        id: c.userId,
        name: c.name,
        age: ageOn(c.birthDate.toISOString().slice(0, 10)),
        bio: c.bio,
        interests: c.interests,
        mood: c.moodExpiresAt && c.moodExpiresAt > now ? c.mood : null,
        distance: distanceLabel(km),
        photoUrl: c.photoMime ? `/users/${c.userId}/photo` : null,
      }));

    return { profiles: results };
  }
}
