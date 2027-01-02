import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const PAGE_SIZE = 50;

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  // Only the two people in an active match can read or send messages. Everyone else gets "not found".
  private async activeMatchFor(userId: string, matchId: string) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true, userLowId: true, userHighId: true, endedAt: true },
    });
    if (!match || (match.userLowId !== userId && match.userHighId !== userId)) {
      throw new NotFoundException('Match not found.');
    }
    return match;
  }

  async listMessages(userId: string, matchId: string) {
    await this.activeMatchFor(userId, matchId);
    const rows = await this.prisma.message.findMany({
      where: { matchId },
      orderBy: { createdAt: 'desc' },
      take: PAGE_SIZE,
      select: { id: true, senderId: true, body: true, createdAt: true },
    });
    // Sent oldest first, so the app can show the latest message at the bottom.
    return rows.reverse().map((m) => ({
      id: m.id,
      fromMe: m.senderId === userId,
      body: m.body,
      createdAt: m.createdAt,
    }));
  }

  async sendMessage(userId: string, matchId: string, body: string) {
    const match = await this.activeMatchFor(userId, matchId);
    if (match.endedAt) throw new ForbiddenException({ code: 'match_ended', message: 'This match has ended.' });

    const otherId = match.userLowId === userId ? match.userHighId : match.userLowId;
    const blocked = await this.prisma.block.findFirst({
      where: { OR: [{ blockerId: userId, blockedId: otherId }, { blockerId: otherId, blockedId: userId }] },
      select: { blockerId: true },
    });
    if (blocked) throw new ForbiddenException({ code: 'blocked', message: 'You cannot message this person.' });

    const message = await this.prisma.message.create({
      data: { matchId, senderId: userId, body: body.trim() },
      select: { id: true, body: true, createdAt: true },
    });
    return { id: message.id, fromMe: true, body: message.body, createdAt: message.createdAt };
  }
}
