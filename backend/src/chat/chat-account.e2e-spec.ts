import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getStorageToken, ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../app.module';
import { Mail, Mailer, MAILER } from '../mail/mailer';
import { PrismaService } from '../prisma/prisma.service';

class CaptureMailer implements Mailer {
  sent: Mail[] = [];
  async send(mail: Mail): Promise<void> {
    this.sent.push(mail);
  }
  lastToken(): string {
    const match = /token=([A-Za-z0-9_-]+)/.exec(this.sent[this.sent.length - 1]?.text ?? '');
    if (!match) throw new Error('No token in the last email');
    return match[1];
  }
}

const PASSWORD = 'correct-horse-1';
const ADULT_DOB = '1999-05-10';

type TestUser = { id: string; email: string; headers: { Authorization: string } };

describe('Chat, profile and account (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const mailer = new CaptureMailer();
  const server = () => app.getHttpServer();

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
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE users, profiles, preferences, sessions, email_tokens, swipes, matches, blocks, messages CASCADE',
    );
  });

  async function createUser(name: string): Promise<TestUser> {
    const email = `${name.toLowerCase()}@example.com`;
    await request(server())
      .post('/auth/signup')
      .send({ email, password: PASSWORD, name, dateOfBirth: ADULT_DOB, gender: 'woman', acceptedTerms: true })
      .expect(201);
    await request(server()).post('/auth/verify-email').send({ token: mailer.lastToken() }).expect(200);
    const login = await request(server()).post('/auth/login').send({ email, password: PASSWORD }).expect(200);
    const headers = { Authorization: `Bearer ${login.body.accessToken as string}` };
    const me = await request(server()).get('/me').set(headers).expect(200);
    return { id: me.body.id as string, email, headers };
  }

  // Two people who like each other, so a match exists. Returns the match id.
  async function matchBetween(a: TestUser, b: TestUser): Promise<string> {
    await request(server()).post('/swipes').set(a.headers).send({ targetId: b.id, action: 'like' }).expect(201);
    const res = await request(server()).post('/swipes').set(b.headers).send({ targetId: a.id, action: 'like' }).expect(201);
    expect(res.body.matched).toBe(true);
    return res.body.matchId as string;
  }

  const send = (user: TestUser, matchId: string, body: string) =>
    request(server()).post(`/matches/${matchId}/messages`).set(user.headers).send({ body });
  const list = (user: TestUser, matchId: string) => request(server()).get(`/matches/${matchId}/messages`).set(user.headers);

  it('lets both people in a match send and read messages, oldest first', async () => {
    const ananya = await createUser('Ananya');
    const meera = await createUser('Meera');
    const matchId = await matchBetween(ananya, meera);

    await send(ananya, matchId, 'Hi Meera').expect(201);
    await send(meera, matchId, 'Hello Ananya').expect(201);

    const res = await list(meera, matchId).expect(200);
    expect(res.body.map((m: { body: string }) => m.body)).toEqual(['Hi Meera', 'Hello Ananya']);
    expect(res.body.map((m: { fromMe: boolean }) => m.fromMe)).toEqual([false, true]);
    expect(JSON.stringify(res.body)).not.toContain(ananya.id);
  });

  it('hides a match from anyone who is not in it', async () => {
    const ananya = await createUser('Ananya');
    const meera = await createUser('Meera');
    const kavya = await createUser('Kavya');
    const matchId = await matchBetween(ananya, meera);

    await list(kavya, matchId).expect(404);
    await send(kavya, matchId, 'Can I join?').expect(404);
  });

  it('rejects empty and too long messages', async () => {
    const ananya = await createUser('Ananya');
    const meera = await createUser('Meera');
    const matchId = await matchBetween(ananya, meera);

    await send(ananya, matchId, '').expect(400);
    await send(ananya, matchId, 'x'.repeat(1001)).expect(400);
  });

  it('stops messages once the match is ended, and after a block', async () => {
    const ananya = await createUser('Ananya');
    const meera = await createUser('Meera');
    const kavya = await createUser('Kavya');

    const endedMatch = await matchBetween(ananya, meera);
    await request(server()).delete(`/matches/${endedMatch}`).set(ananya.headers).expect(204);
    const endedRes = await send(meera, endedMatch, 'Still there?').expect(403);
    expect(endedRes.body.code).toBe('match_ended');

    const blockedMatch = await matchBetween(ananya, kavya);
    await prisma.block.create({ data: { blockerId: kavya.id, blockedId: ananya.id } });
    const blockedRes = await send(ananya, blockedMatch, 'Hi').expect(403);
    expect(blockedRes.body.code).toBe('blocked');
  });

  it('saves profile edits and rejects invalid ones', async () => {
    const ananya = await createUser('Ananya');

    await request(server())
      .patch('/me/profile')
      .set(ananya.headers)
      .send({ name: 'Ananya P', bio: '  Tea and books  ', interests: ['Tea', 'Books'] })
      .expect(204);
    const me = await request(server()).get('/me').set(ananya.headers).expect(200);
    expect(me.body.profile.name).toBe('Ananya P');
    expect(me.body.profile.bio).toBe('Tea and books');
    expect(me.body.profile.interests).toEqual(['Tea', 'Books']);

    await request(server()).patch('/me/profile').set(ananya.headers).send({ name: '' }).expect(400);
    await request(server()).patch('/me/profile').set(ananya.headers).send({ interests: Array(11).fill('x') }).expect(400);
  });

  it('saves gender and rejects an unknown value', async () => {
    const ananya = await createUser('Ananya');

    await request(server()).patch('/me/profile').set(ananya.headers).send({ gender: 'woman' }).expect(204);
    const me = await request(server()).get('/me').set(ananya.headers).expect(200);
    expect(me.body.profile.gender).toBe('woman');

    await request(server()).patch('/me/profile').set(ananya.headers).send({ gender: 'robot' }).expect(400);
  });

  it('sets a mood that lasts one hour and hides it in discovery once it expires', async () => {
    const ananya = await createUser('Ananya');
    const meera = await createUser('Meera');
    await request(server()).put('/me/location').set(ananya.headers).send({ latitude: 12.9, longitude: 77.6 }).expect(204);
    await request(server()).put('/me/location').set(meera.headers).send({ latitude: 12.9, longitude: 77.61 }).expect(204);

    await request(server()).put('/me/mood').set(meera.headers).send({ mood: 'Chill' }).expect(204);
    const me = await request(server()).get('/me').set(meera.headers).expect(200);
    expect(me.body.profile.mood).toBe('Chill');
    const minutesLeft = (new Date(me.body.profile.moodExpiresAt).getTime() - Date.now()) / 60000;
    expect(minutesLeft).toBeGreaterThan(58);
    expect(minutesLeft).toBeLessThanOrEqual(60);

    const shown = await request(server()).get('/discovery').set(ananya.headers).expect(200);
    expect(shown.body.profiles.find((p: { id: string }) => p.id === meera.id).mood).toBe('Chill');

    await prisma.profile.update({ where: { userId: meera.id }, data: { moodExpiresAt: new Date(Date.now() - 1000) } });
    const later = await request(server()).get('/discovery').set(ananya.headers).expect(200);
    expect(later.body.profiles.find((p: { id: string }) => p.id === meera.id).mood).toBeNull();

    await request(server()).put('/me/mood').set(meera.headers).send({ mood: 'Party mode' }).expect(400);
    await request(server()).delete('/me/mood').set(meera.headers).expect(204);
    const cleared = await request(server()).get('/me').set(meera.headers).expect(200);
    expect(cleared.body.profile.mood).toBeNull();
  });

  it('uploads a photo, serves it publicly and shows its URL in discovery', async () => {
    const ananya = await createUser('Ananya');
    const meera = await createUser('Meera');
    await request(server()).put('/me/location').set(ananya.headers).send({ latitude: 12.9, longitude: 77.6 }).expect(204);
    await request(server()).put('/me/location').set(meera.headers).send({ latitude: 12.9, longitude: 77.61 }).expect(204);

    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
    await request(server()).post('/me/photo').set(meera.headers).attach('photo', png, { filename: 'a.png', contentType: 'image/png' }).expect(204);

    const own = await request(server()).get(`/me`).set(meera.headers).expect(200);
    expect(own.body.profile.photoUrl).toBe(`/users/${meera.id}/photo`);

    const served = await request(server()).get(`/users/${meera.id}/photo`).expect(200);
    expect(served.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(Buffer.from(served.body), png)).toBe(0);

    const shown = await request(server()).get('/discovery').set(ananya.headers).expect(200);
    expect(shown.body.profiles.find((p: { id: string }) => p.id === meera.id).photoUrl).toBe(`/users/${meera.id}/photo`);

    await request(server()).post('/me/photo').set(meera.headers).attach('photo', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' }).expect(400);
    await request(server()).get(`/users/${ananya.id}/photo`).expect(404);
  });

  it('saves discovery preferences and rejects a minimum age above the maximum', async () => {
    const ananya = await createUser('Ananya');

    await request(server())
      .put('/me/preferences')
      .set(ananya.headers)
      .send({ interestedIn: 'man', minAge: 24, maxAge: 32, maxDistanceKm: 15 })
      .expect(204);
    const me = await request(server()).get('/me').set(ananya.headers).expect(200);
    expect(me.body.preferences).toEqual({ interestedIn: 'man', minAge: 24, maxAge: 32, maxDistanceKm: 15 });

    await request(server())
      .put('/me/preferences')
      .set(ananya.headers)
      .send({ minAge: 40, maxAge: 30, maxDistanceKm: 15 })
      .expect(400);
  });

  it('deactivated accounts lose access and cannot sign in', async () => {
    const ananya = await createUser('Ananya');

    await request(server()).post('/me/deactivate').set(ananya.headers).expect(204);
    await request(server()).get('/me').set(ananya.headers).expect(401);
    const login = await request(server()).post('/auth/login').send({ email: ananya.email, password: PASSWORD }).expect(403);
    expect(login.body.code).toBe('account_deactivated');
  });

  it('a deletion request can be cancelled by signing in during the grace period', async () => {
    const ananya = await createUser('Ananya');

    const res = await request(server()).delete('/me').set(ananya.headers).expect(202);
    expect(res.body.message).toContain('7 days');
    // Signing in during the grace period cancels the deletion.
    await request(server()).post('/auth/login').send({ email: ananya.email, password: PASSWORD }).expect(200);
    const me = await request(server()).get('/me').set(ananya.headers);
    expect(me.body.status).toBe('active');
  });
});
