import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ageOn } from '../common/age';
import { PrismaService } from '../prisma/prisma.service';

const UNDO_WINDOW_MS = 5 * 60_000;

const sortPair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);

@Injectable()
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  async swipe(actorId: string, targetId: string, action: 'like' | 'pass') {
    if (targetId === actorId) throw new BadRequestException('You cannot swipe on yourself.');
    await this.assertCanInteract(actorId, targetId);

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.swipe.findUnique({ where: { actorId_targetId: { actorId, targetId } } });
      if (existing) throw new ConflictException({ code: 'already_swiped', message: 'You already responded to this profile.' });
      await tx.swipe.create({ data: { actorId, targetId, action } });

      if (action !== 'like') return { matched: false as const };

      // Lock the pair before reading the other person's like. If both people like at the same moment,
      // the second transaction waits here and then sees the first like, so exactly one match is created.
      const [userLowId, userHighId] = sortPair(actorId, targetId);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userLowId + ':' + userHighId}, 0))`;

      const reverse = await tx.swipe.findUnique({ where: { actorId_targetId: { actorId: targetId, targetId: actorId } } });
      if (!reverse || reverse.action !== 'like') return { matched: false as const };

      const match = await tx.match.findUnique({ where: { userLowId_userHighId: { userLowId, userHighId } } });
      if (match) return { matched: true as const, matchId: match.id };
      const created = await tx.match.create({ data: { userLowId, userHighId } });
      return { matched: true as const, matchId: created.id };
    });
  }

  async undoLastSwipe(actorId: string) {
    const last = await this.prisma.swipe.findFirst({ where: { actorId }, orderBy: { createdAt: 'desc' } });
    if (!last || Date.now() - last.createdAt.getTime() > UNDO_WINDOW_MS) {
      throw new NotFoundException({ code: 'nothing_to_undo', message: 'There is nothing to undo.' });
    }
    if (last.action === 'like') {
      const [userLowId, userHighId] = sortPair(actorId, last.targetId);
      const match = await this.prisma.match.findUnique({ where: { userLowId_userHighId: { userLowId, userHighId } } });
      if (match) {
        throw new ConflictException({ code: 'cannot_undo_match', message: 'You cannot undo a like that made a match.' });
      }
    }
    await this.prisma.swipe.delete({ where: { id: last.id } });
    return { undone: true as const };
  }

  async listMatches(userId: string) {
    const matches = await this.prisma.match.findMany({
      where: { endedAt: null, OR: [{ userLowId: userId }, { userHighId: userId }] },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        userLowId: true,
        userHighId: true,
        userLow: { select: { status: true, profile: { select: { name: true, birthDate: true } } } },
        userHigh: { select: { status: true, profile: { select: { name: true, birthDate: true } } } },
      },
    });
    return matches.flatMap((m) => {
      const other = m.userLowId === userId ? m.userHigh : m.userLow;
      const otherId = m.userLowId === userId ? m.userHighId : m.userLowId;
      if (other.status !== 'active' || !other.profile) return [];
      return [
        {
          id: m.id,
          matchedAt: m.createdAt,
          user: {
            id: otherId,
            name: other.profile.name,
            age: ageOn(other.profile.birthDate.toISOString().slice(0, 10)),
          },
        },
      ];
    });
  }

  async unmatch(userId: string, matchId: string): Promise<void> {
    const match = await this.prisma.match.findFirst({
      where: { id: matchId, endedAt: null, OR: [{ userLowId: userId }, { userHighId: userId }] },
      select: { id: true },
    });
    if (!match) throw new NotFoundException({ code: 'match_not_found', message: 'Match not found.' });
    await this.prisma.match.update({ where: { id: matchId }, data: { endedAt: new Date(), endedById: userId } });
  }

  // A profile is only available if the person is active, verified, and not blocked in either direction.
  private async assertCanInteract(actorId: string, targetId: string): Promise<void> {
    const target = await this.prisma.user.findFirst({
      where: {
        id: targetId,
        status: 'active',
        emailVerifiedAt: { not: null },
        blocksReceived: { none: { blockerId: actorId } },
        blocksMade: { none: { blockedId: actorId } },
      },
      select: { id: true },
    });
    if (!target) throw new NotFoundException({ code: 'profile_not_found', message: 'This profile is not available.' });
  }
}
