import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { ageOn } from '../common/age';
import { getEnv } from '../config/env';
import { MAILER, Mailer } from '../mail/mailer';
import { PrismaService } from '../prisma/prisma.service';
import { ForgotPasswordDto, LoginDto, ResetPasswordDto, SignupDto } from './dto/auth.dto';

const ACCESS_TOKEN_SECONDS = 15 * 60;
const REFRESH_TOKEN_DAYS = 30;
const VERIFY_EMAIL_MINUTES = 15;
const RESET_PASSWORD_MINUTES = 60;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

const SIGNUP_RESPONSE = { message: 'Check your email to verify your account.' };
const FORGOT_RESPONSE = { message: 'If an account exists for that email, we sent instructions.' };
const INVALID_LOGIN = 'Invalid email or password.';
const RESEND_RESPONSE = { message: 'If this email has an account that is not verified yet, a new link is on its way.' };
const SESSION_ENDED = 'Your session has ended. Sign in again.';

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');
const newToken = (): string => randomBytes(32).toString('base64url');
const normalizeEmail = (email: string): string => email.trim().toLowerCase();
const isUniqueViolation = (err: unknown): boolean =>
  typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private dummyHash: Promise<string> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @Inject(MAILER) private readonly mailer: Mailer,
  ) {}

  async signup(dto: SignupDto) {
    const age = ageOn(dto.dateOfBirth);
    if (age === null) throw new BadRequestException('Enter a valid date of birth.');
    if (age < 18) throw new BadRequestException('You must be 18 or older to use Fursat.');

    const email = normalizeEmail(dto.email);

    let phoneCountryCode: string | null = null;
    if (dto.phone) {
      if (!dto.countryCode) throw new BadRequestException('Choose a country for your mobile number.');
      const country = await this.prisma.country.findUnique({ where: { code: dto.countryCode } });
      if (!country) throw new BadRequestException('Choose a country from the list.');
      if (!dto.phone.startsWith(country.dialCode) || dto.phone.length <= country.dialCode.length) {
        throw new BadRequestException(`The mobile number must start with ${country.dialCode} for ${country.name}.`);
      }
      phoneCountryCode = country.code;
    }

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });

    let userId: string;
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          phone: dto.phone ?? null,
          phoneCountryCode,
          profile: {
            create: {
              name: dto.name.trim(),
              birthDate: new Date(dto.dateOfBirth),
              gender: dto.gender,
              ...(dto.latitude !== undefined && dto.longitude !== undefined
                ? { latitude: dto.latitude, longitude: dto.longitude, locationUpdatedAt: new Date() }
                : {}),
            },
          },
          preferences: { create: {} },
        },
        select: { id: true },
      });
      userId = user.id;
    } catch (err) {
      // Same reply as a new account, so signup does not reveal which emails are registered.
      if (isUniqueViolation(err)) return SIGNUP_RESPONSE;
      throw err;
    }

    await this.sendEmailToken(userId, email, 'verify_email', VERIFY_EMAIL_MINUTES, 'Verify your Fursat email', '/verify-email');
    return SIGNUP_RESPONSE;
  }

  // Sends a new verification link only to an account that is still unverified. Same reply either way.
  async resendVerification(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: normalizeEmail(dto.email) } });
    if (user && !user.emailVerifiedAt && user.status === 'active') {
      await this.sendEmailToken(user.id, user.email, 'verify_email', VERIFY_EMAIL_MINUTES, 'Verify your Fursat email', '/verify-email');
    }
    return RESEND_RESPONSE;
  }

  async verifyEmail(token: string) {
    const record = await this.findValidToken(token, 'verify_email');
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
      this.prisma.emailToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    return { message: 'Email verified. You can sign in now.' };
  }

  async login(dto: LoginDto, userAgent?: string) {
    const user = await this.prisma.user.findUnique({ where: { email: normalizeEmail(dto.email) } });
    if (!user) {
      // Spend the same time as a real check, so response timing does not reveal accounts.
      await this.verifyAgainstDummy(dto.password);
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new HttpException(
        { code: 'account_locked', message: 'Too many attempts. Try again in a few minutes.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const passwordOk = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordOk) {
      const failed = user.failedLoginCount + 1;
      await this.prisma.user.update({
        where: { id: user.id },
        data:
          failed >= MAX_FAILED_LOGINS
            ? { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
            : { failedLoginCount: failed },
      });
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    if (user.failedLoginCount > 0 || user.lockedUntil) {
      await this.prisma.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null } });
    }

    if (user.status === 'banned') {
      throw new ForbiddenException({ code: 'account_banned', message: 'This account is not available.' });
    }
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException({ code: 'email_not_verified', message: 'Verify your email before signing in.' });
    }
    if (user.status === 'deactivated') {
      throw new ForbiddenException({
        code: 'account_deactivated',
        message: 'This account is deactivated. Reactivate it to continue.',
      });
    }
    if (user.status === 'pending_deletion') {
      // Signing in during the grace period cancels the deletion.
      await this.prisma.user.update({ where: { id: user.id }, data: { status: 'active' } });
    }

    return this.issueSession(user.id, userAgent);
  }

  async refresh(refreshToken: string, userAgent?: string) {
    const session = await this.prisma.session.findUnique({ where: { refreshTokenHash: sha256(refreshToken) } });
    if (!session) throw new UnauthorizedException(SESSION_ENDED);

    if (session.revokedAt) {
      // A token that was already rotated came back: assume it leaked and end every session for this user.
      await this.prisma.session.updateMany({
        where: { userId: session.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      this.logger.warn('Refresh token reuse detected; all sessions for that user were revoked.');
      throw new UnauthorizedException(SESSION_ENDED);
    }
    if (session.expiresAt < new Date()) throw new UnauthorizedException(SESSION_ENDED);

    const user = await this.prisma.user.findUnique({ where: { id: session.userId }, select: { status: true } });
    if (!user || user.status !== 'active') throw new UnauthorizedException(SESSION_ENDED);

    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date(), lastUsedAt: new Date() },
    });
    return this.issueSession(session.userId, userAgent);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { refreshTokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: normalizeEmail(dto.email) } });
    // Works for unverified accounts too: opening the reset link proves the person owns the mailbox.
    if (user && user.status === 'active') {
      await this.sendEmailToken(user.id, user.email, 'reset_password', RESET_PASSWORD_MINUTES, 'Reset your Fursat password', '/reset-password');
    }
    return FORGOT_RESPONSE;
  }

  async resetPassword(dto: ResetPasswordDto) {
    const record = await this.findValidToken(dto.token, 'reset_password');
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const owner = await this.prisma.user.findUnique({ where: { id: record.userId }, select: { emailVerifiedAt: true } });
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        // The reset link was sent to this mailbox, so the email counts as verified.
        data: { passwordHash, failedLoginCount: 0, lockedUntil: null, emailVerifiedAt: owner?.emailVerifiedAt ?? new Date() },
      }),
      this.prisma.emailToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      this.prisma.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    return { message: 'Password updated. Sign in with your new password.' };
  }

  private async issueSession(userId: string, userAgent?: string) {
    const refreshToken = newToken();
    await this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash: sha256(refreshToken),
        userAgent: userAgent ? userAgent.slice(0, 200) : null,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_DAYS * 86_400_000),
      },
    });
    const accessToken = await this.jwt.signAsync(
      { sub: userId },
      { secret: getEnv().JWT_ACCESS_SECRET, expiresIn: ACCESS_TOKEN_SECONDS },
    );
    return { accessToken, refreshToken, tokenType: 'Bearer' as const, expiresIn: ACCESS_TOKEN_SECONDS };
  }

  private async sendEmailToken(
    userId: string,
    to: string,
    purpose: 'verify_email' | 'reset_password',
    minutes: number,
    subject: string,
    path: string,
  ): Promise<void> {
    const token = newToken();
    await this.prisma.emailToken.create({
      data: { userId, purpose, tokenHash: sha256(token), expiresAt: new Date(Date.now() + minutes * 60_000) },
    });
    const link = `${getEnv().APP_URL}${path}?token=${token}`;
    await this.mailer.send({ to, subject, text: `Open this link: ${link}\nIt expires in ${minutes} minute(s) and works once.` });
  }

  private async findValidToken(token: string, purpose: 'verify_email' | 'reset_password') {
    const record = await this.prisma.emailToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!record || record.purpose !== purpose || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestException({ code: 'invalid_or_expired_token', message: 'This link is invalid or has expired.' });
    }
    return record;
  }

  private async verifyAgainstDummy(password: string): Promise<void> {
    this.dummyHash ??= argon2.hash('not-a-real-password', { type: argon2.argon2id });
    await argon2.verify(await this.dummyHash, password).catch(() => false);
  }
}
