import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { getEnv } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';

export type AuthedRequest = Request & { user: { id: string } };

// Accepts "Authorization: Bearer <access token>" and loads the user's status on every call,
// so banned or deactivated accounts lose access immediately.
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException();

    let userId: string | undefined;
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token, {
        secret: getEnv().JWT_ACCESS_SECRET,
      });
      userId = payload.sub;
    } catch {
      throw new UnauthorizedException();
    }
    if (!userId) throw new UnauthorizedException();

    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
    if (!user || user.status !== 'active') throw new UnauthorizedException();

    req.user = { id: userId };
    return true;
  }
}
