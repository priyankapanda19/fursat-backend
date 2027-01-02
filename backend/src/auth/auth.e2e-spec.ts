import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getStorageToken, ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../app.module';
import { Mail, Mailer, MAILER } from '../mail/mailer';
import { PrismaService } from '../prisma/prisma.service';

// Runs against TEST_DATABASE_URL only. Tables are emptied before each test.
class CaptureMailer implements Mailer {
  sent: Mail[] = [];
  async send(mail: Mail): Promise<void> {
    this.sent.push(mail);
  }
  lastToken(): string {
    const text = this.sent[this.sent.length - 1]?.text ?? '';
    const match = /token=([A-Za-z0-9_-]+)/.exec(text);
    if (!match) throw new Error('No token in the last email');
    return match[1];
  }
}

const PASSWORD = 'correct-horse-1';
const EMAIL = 'ananya@example.com';
const ADULT_DOB = '1999-05-10';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const mailer = new CaptureMailer();

  beforeAll(async () => {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    process.env.JWT_ACCESS_SECRET ??= 'test-only-secret-that-is-long-enough-1234567890';
    process.env.APP_URL ??= 'http://localhost:8081';
    process.env.CORS_ORIGIN ??= 'http://localhost:8081';
    process.env.NODE_ENV = 'test';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MAILER)
      .useValue(mailer)
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      // Rate limits are configuration, not login logic, so tests run without counters.
      // Rate limiting itself needs its own test before launch.
      .overrideProvider(getStorageToken())
      .useValue({ increment: async () => ({ totalHits: 0, timeToExpire: 0, isBlocked: false, timeToBlockExpire: 0 }) })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    mailer.sent = [];
    await prisma.$executeRawUnsafe('TRUNCATE TABLE users, profiles, preferences, sessions, email_tokens CASCADE');
  });

  const server = () => app.getHttpServer();
  const signup = (overrides: Record<string, unknown> = {}) =>
    request(server())
      .post('/auth/signup')
      .send({ email: EMAIL, password: PASSWORD, name: 'Ananya', dateOfBirth: ADULT_DOB, gender: 'woman', acceptedTerms: true, ...overrides });
  const login = (email = EMAIL, password = PASSWORD) => request(server()).post('/auth/login').send({ email, password });

  async function signedInUser() {
    await signup().expect(201);
    await request(server()).post('/auth/verify-email').send({ token: mailer.lastToken() }).expect(200);
    return (await login()).body as { accessToken: string; refreshToken: string };
  }

  it('sends a new verification link only to an unverified account, with the same reply', async () => {
    await signup().expect(201);
    expect(mailer.sent).toHaveLength(1);
    const unknown = await request(server()).post('/auth/resend-verification').send({ email: 'nobody@example.com' }).expect(202);
    expect(mailer.sent).toHaveLength(1);
    const known = await request(server()).post('/auth/resend-verification').send({ email: EMAIL }).expect(202);
    expect(known.body).toEqual(unknown.body);
    expect(mailer.sent).toHaveLength(2);
    await request(server()).post('/auth/verify-email').send({ token: mailer.lastToken() }).expect(200);
    await request(server()).post('/auth/resend-verification').send({ email: EMAIL }).expect(202);
    expect(mailer.sent).toHaveLength(2);
  });

  it('rejects anyone under 18', async () => {
    const tooYoung = `${new Date().getUTCFullYear() - 17}-01-01`;
    const res = await signup({ dateOfBirth: tooYoung }).expect(400);
    expect(JSON.stringify(res.body)).toContain('18 or older');
  });

  it('gives the same reply for new and existing emails and sends one email', async () => {
    const first = await signup().expect(201);
    const second = await signup().expect(201);
    expect(second.body).toEqual(first.body);
    expect(mailer.sent).toHaveLength(1);
  });

  it('does not let a user in before the email is verified', async () => {
    await signup();
    const res = await login().expect(403);
    expect(res.body.code).toBe('email_not_verified');
  });

  it('verifies email, signs in, and returns only the signed-in user own data', async () => {
    const tokens = await signedInUser();
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();

    const me = await request(server()).get('/me').set('Authorization', `Bearer ${tokens.accessToken}`).expect(200);
    expect(me.body.email).toBe(EMAIL);
    expect(me.body.profile.name).toBe('Ananya');
    expect(JSON.stringify(me.body)).not.toContain('passwordHash');
    expect(JSON.stringify(me.body)).not.toContain('location');
  });

  it('rejects requests without a valid access token', async () => {
    await request(server()).get('/me').expect(401);
    await request(server()).get('/me').set('Authorization', 'Bearer not-a-real-token').expect(401);
  });

  it('rotates refresh tokens and ends all sessions when an old one is reused', async () => {
    const tokens = await signedInUser();
    const rotated = await request(server()).post('/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(200);
    expect(rotated.body.refreshToken).not.toBe(tokens.refreshToken);

    await request(server()).post('/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
    await request(server()).post('/auth/refresh').send({ refreshToken: rotated.body.refreshToken }).expect(401);
  });

  it('ends the session on logout', async () => {
    const tokens = await signedInUser();
    await request(server()).post('/auth/logout').send({ refreshToken: tokens.refreshToken }).expect(204);
    await request(server()).post('/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
  });

  it('locks the account after repeated wrong passwords, even with the right one', async () => {
    await signedInUser();
    for (let i = 0; i < 5; i++) {
      await login(EMAIL, 'wrong-password-1').expect(401);
    }
    const res = await login().expect(429);
    expect(res.body.code).toBe('account_locked');
  });

  it('answers forgot-password the same way for unknown emails', async () => {
    await signedInUser();
    const known = await request(server()).post('/auth/forgot-password').send({ email: EMAIL }).expect(202);
    const unknown = await request(server()).post('/auth/forgot-password').send({ email: 'nobody@example.com' }).expect(202);
    expect(unknown.body).toEqual(known.body);
  });

  it('saves the country for a phone number and rejects a number from another country', async () => {
    await request(server()).post('/auth/signup').send({ name: 'Sing', email: 'sg@example.com', password: PASSWORD, gender: 'man', dateOfBirth: ADULT_DOB, phone: '+6581234567', countryCode: 'SG', acceptedTerms: true }).expect(201);
    await request(server()).post('/auth/signup').send({ name: 'Mix', email: 'mix@example.com', password: PASSWORD, gender: 'man', dateOfBirth: ADULT_DOB, phone: '+919876543210', countryCode: 'SG', acceptedTerms: true }).expect(400);
    await request(server()).post('/auth/signup').send({ name: 'NoCountry', email: 'nocountry@example.com', password: PASSWORD, gender: 'man', dateOfBirth: ADULT_DOB, phone: '+919876543210', acceptedTerms: true }).expect(400);
    const saved = await prisma.user.findUnique({ where: { email: 'sg@example.com' } });
    expect(saved?.phoneCountryCode).toBe('SG');
  });

  it('saves the device location given at signup', async () => {
    await request(server()).post('/auth/signup').send({ name: 'Locy', email: 'loc@example.com', password: PASSWORD, gender: 'woman', dateOfBirth: ADULT_DOB, latitude: 12.9352, longitude: 77.6245, acceptedTerms: true }).expect(201);
    const saved = await prisma.profile.findFirst({ where: { user: { email: 'loc@example.com' } } });
    expect(saved?.latitude).toBeCloseTo(12.9352);
    expect(saved?.longitude).toBeCloseTo(77.6245);
  });

  it('lets an unverified account reset its password, which also verifies the email', async () => {
    const email = 'unverified@example.com';
    await request(server()).post('/auth/signup').send({ name: 'Unverified', email, password: 'old-password-1', dateOfBirth: '1995-05-05', gender: 'woman', acceptedTerms: true }).expect(201);
    await request(server()).post('/auth/forgot-password').send({ email }).expect(202);
    const token = mailer.lastToken();
    await request(server()).post('/auth/reset-password').send({ token, password: 'new-password-123' }).expect(200);
    await request(server()).post('/auth/login').send({ email, password: 'new-password-123' }).expect(200);
  });

  it('resets the password once, signs out other sessions, and does not accept the link twice', async () => {
    const tokens = await signedInUser();
    await request(server()).post('/auth/forgot-password').send({ email: EMAIL }).expect(202);
    const resetToken = mailer.lastToken();

    await request(server())
      .post('/auth/reset-password')
      .send({ token: resetToken, password: 'new-password-123' })
      .expect(200);

    await login(EMAIL, PASSWORD).expect(401);
    await login(EMAIL, 'new-password-123').expect(200);
    await request(server()).post('/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
    await request(server())
      .post('/auth/reset-password')
      .send({ token: resetToken, password: 'another-password-1' })
      .expect(400);
  });
});
