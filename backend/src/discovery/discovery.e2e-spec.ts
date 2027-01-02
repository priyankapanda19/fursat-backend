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
// Mumbai area: two people about 0.5 km apart, and one person in Delhi (far away).
const ANANYA = { lat: 19.076, lng: 72.8777 };
const MEERA = { lat: 19.08, lng: 72.88 };
const KAVYA_DELHI = { lat: 28.6139, lng: 77.209 };

type TestUser = { id: string; headers: { Authorization: string } };

describe('Discovery and matching (e2e)', () => {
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
      // Rate limits are tested separately; these tests check matching rules.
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
      'TRUNCATE TABLE users, profiles, preferences, sessions, email_tokens, swipes, matches, blocks CASCADE',
    );
  });

  // Creates a verified, signed-in user, optionally with a location.
  async function createUser(name: string, location?: { lat: number; lng: number }): Promise<TestUser> {
    const email = `${name.toLowerCase()}@example.com`;
    await request(server())
      .post('/auth/signup')
      .send({ email, password: PASSWORD, name, dateOfBirth: ADULT_DOB, gender: 'woman', acceptedTerms: true })
      .expect(201);
    await request(server()).post('/auth/verify-email').send({ token: mailer.lastToken() }).expect(200);
    const login = await request(server()).post('/auth/login').send({ email, password: PASSWORD }).expect(200);
    const headers = { Authorization: `Bearer ${login.body.accessToken as string}` };
    const me = await request(server()).get('/me').set(headers).expect(200);
    if (location) {
      await request(server())
        .put('/me/location')
        .set(headers)
        .send({ latitude: location.lat, longitude: location.lng })
        .expect(204);
    }
    return { id: me.body.id as string, headers };
  }

  const discovery = (user: TestUser) => request(server()).get('/discovery').set(user.headers);
  const swipe = (actor: TestUser, targetId: string, action: 'like' | 'pass') =>
    request(server()).post('/swipes').set(actor.headers).send({ targetId, action });
  const profileIds = (res: request.Response): string[] => res.body.profiles.map((p: { id: string }) => p.id);

  it('shows nearby people, hides far ones and yourself, and never returns coordinates', async () => {
    const ananya = await createUser('Ananya', ANANYA);
    const meera = await createUser('Meera', MEERA);
    const kavya = await createUser('Kavya', KAVYA_DELHI);

    const res = await discovery(ananya).expect(200);
    expect(profileIds(res)).toContain(meera.id);
    expect(profileIds(res)).not.toContain(kavya.id);
    expect(profileIds(res)).not.toContain(ananya.id);

    const meeraCard = res.body.profiles.find((p: { id: string }) => p.id === meera.id);
    expect(meeraCard.distance).toBe('Less than 1 km away');
    expect(JSON.stringify(res.body)).not.toMatch(/latitude|longitude/);
  });

  it('asks for a location before showing anyone', async () => {
    const noLocation = await createUser('Riya');
    const res = await discovery(noLocation).expect(400);
    expect(res.body.code).toBe('location_required');
  });

  it('hides a profile after a pass', async () => {
    const ananya = await createUser('Ananya', ANANYA);
    const meera = await createUser('Meera', MEERA);

    const res = await swipe(ananya, meera.id, 'pass').expect(201);
    expect(res.body.matched).toBe(false);
    expect(profileIds(await discovery(ananya).expect(200))).not.toContain(meera.id);
  });

  it('creates exactly one match when both people like each other', async () => {
    const ananya = await createUser('Ananya', ANANYA);
    const meera = await createUser('Meera', MEERA);

    const first = await swipe(ananya, meera.id, 'like').expect(201);
    expect(first.body.matched).toBe(false);
    // A one-sided like still shows the liker to the other person.
    expect(profileIds(await discovery(meera).expect(200))).toContain(ananya.id);

    const second = await swipe(meera, ananya.id, 'like').expect(201);
    expect(second.body.matched).toBe(true);
    expect(await prisma.match.count()).toBe(1);

    const ananyaMatches = await request(server()).get('/matches').set(ananya.headers).expect(200);
    const meeraMatches = await request(server()).get('/matches').set(meera.headers).expect(200);
    expect(ananyaMatches.body[0].user.id).toBe(meera.id);
    expect(meeraMatches.body[0].user.id).toBe(ananya.id);
    expect(JSON.stringify(ananyaMatches.body)).not.toMatch(/latitude|longitude|passwordHash/);
  });

  it('rejects swiping twice on the same profile and swiping on yourself', async () => {
    const ananya = await createUser('Ananya', ANANYA);
    const meera = await createUser('Meera', MEERA);

    await swipe(ananya, meera.id, 'pass').expect(201);
    const again = await swipe(ananya, meera.id, 'like').expect(409);
    expect(again.body.code).toBe('already_swiped');

    await swipe(ananya, ananya.id, 'like').expect(400);
  });

  it('undoes the last swipe, but not one that made a match', async () => {
    const ananya = await createUser('Ananya', ANANYA);
    const meera = await createUser('Meera', MEERA);

    await swipe(ananya, meera.id, 'pass').expect(201);
    await request(server()).post('/swipes/undo').set(ananya.headers).expect(200);
    expect(profileIds(await discovery(ananya).expect(200))).toContain(meera.id);

    await request(server()).post('/swipes/undo').set(ananya.headers).expect(404);

    await swipe(ananya, meera.id, 'like').expect(201);
    await swipe(meera, ananya.id, 'like').expect(201);
    const blocked = await request(server()).post('/swipes/undo').set(ananya.headers).expect(409);
    expect(blocked.body.code).toBe('cannot_undo_match');
  });

  it('removes a match for both people when either unmatches, and hides it from outsiders', async () => {
    const ananya = await createUser('Ananya', ANANYA);
    const meera = await createUser('Meera', MEERA);
    const kavya = await createUser('Kavya', KAVYA_DELHI);

    await swipe(ananya, meera.id, 'like').expect(201);
    const match = await swipe(meera, ananya.id, 'like').expect(201);
    const matchId = match.body.matchId as string;

    await request(server()).delete(`/matches/${matchId}`).set(kavya.headers).expect(404);
    await request(server()).delete(`/matches/${matchId}`).set(ananya.headers).expect(204);

    expect((await request(server()).get('/matches').set(ananya.headers).expect(200)).body).toEqual([]);
    expect((await request(server()).get('/matches').set(meera.headers).expect(200)).body).toEqual([]);
  });

  it('hides blocked people in both directions and blocks swiping on them', async () => {
    const ananya = await createUser('Ananya', ANANYA);
    const meera = await createUser('Meera', MEERA);
    await prisma.block.create({ data: { blockerId: ananya.id, blockedId: meera.id } });

    expect(profileIds(await discovery(ananya).expect(200))).not.toContain(meera.id);
    expect(profileIds(await discovery(meera).expect(200))).not.toContain(ananya.id);

    await swipe(ananya, meera.id, 'like').expect(404);
    await swipe(meera, ananya.id, 'like').expect(404);
  });

  it('requires a signed-in user for discovery and swipes', async () => {
    await request(server()).get('/discovery').expect(401);
    await request(server())
      .post('/swipes')
      .send({ targetId: '00000000-0000-4000-8000-000000000000', action: 'like' })
      .expect(401);
  });
});
