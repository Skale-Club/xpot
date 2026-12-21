import { readdirSync, readFileSync } from 'node:fs';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { Express, Request, RequestHandler, Response } from 'express';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ db: null as any, resolveKey: null as any }));
vi.mock('jose', async (original) => ({
  ...await original<typeof import('jose')>(),
  createRemoteJWKSet: () => (...args: unknown[]) => state.resolveKey(...args),
}));
vi.mock('../server/db.js', async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const schema = await import('../shared/schema.js');
  state.db = new PGlite();
  await state.db.exec('CREATE TABLE _xpot_migrations (name text PRIMARY KEY, applied_at timestamp DEFAULT now())');
  const migrations = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
    await state.db.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }
  return { db: drizzle(state.db, { schema }), pool: {} };
});

import { registerAccountLinkRoutes } from '../server/auth/accountLinks.js';
import { registerGoogleLoginRoutes } from '../server/auth/googleLogin.js';
import { verifyGoogleIdentity } from '../server/auth/googleIdentity.js';
import { registerPhoneAuthRoutes, startSession } from '../server/auth/phoneAuth.js';
import { registerPlayReviewAuthRoutes, requirePlayReviewSession } from '../server/auth/playReviewAuth.js';
import { createAuthRouter } from '../server/routes/xpot/auth.js';

const primaryProject = 'test-primary-project';
const reviewProject = 'test-review-project';
const subject = 'test-review-identity';
const email = 'play-review@example.test';
const userId = '11111111-2222-4333-8444-555555555555';
const ordinaryUserId = 'ordinary-catalog-user';
const origin = 'https://xpot.example.test';
const routes = new Map<string, RequestHandler[]>();
let ipSequence = 0;
let organizationId: number;
let repId: number;
let privateKey: Awaited<ReturnType<typeof generateKeyPair>>['privateKey'];
const query = async (sql: string, params: unknown[] = []) => (await state.db.query(sql, params)).rows;

beforeAll(async () => {
  const key = await generateKeyPair('RS256');
  privateKey = key.privateKey;
  state.resolveKey = createLocalJWKSet({ keys: [{ ...await exportJWK(key.publicKey), kid: 'test-key', alg: 'RS256' }] });
  const [org] = await query(`INSERT INTO organizations (name,slug,distribution) VALUES ('Review test','xpot-play-review','own') RETURNING id`);
  organizationId = org.id;
  await query(`INSERT INTO users (id,is_admin) VALUES ($1,false)`, [userId]);
  const [rep] = await query(`INSERT INTO sales_reps (user_id,display_name,role,is_active) VALUES ($1,'Review test','rep',true) RETURNING id`, [userId]);
  repId = rep.id;
  await query(`INSERT INTO organization_memberships (organization_id,rep_id,role) VALUES ($1,$2,'member')`, [organizationId, repId]);
  await query(`INSERT INTO auth_google_identities (project_id,subject,user_id,provider,email) VALUES ($1,$2,$3,'password',$4)`,
    [reviewProject, subject, userId, email]);
  await query(`INSERT INTO users (id,is_admin) VALUES ($1,false)`, [ordinaryUserId]);
  await query(`INSERT INTO sales_reps (user_id,display_name,role,is_active) VALUES ($1,'Regular rep','rep',true)`, [ordinaryUserId]);

  const app = Object.fromEntries(['GET', 'POST', 'PUT', 'DELETE'].map(method => [
    method.toLowerCase(), (path: string, ...handlers: RequestHandler[]) => routes.set(`${method} ${path}`, handlers),
  ])) as unknown as Express;
  registerPhoneAuthRoutes(app, { live: false, send: async () => {} });
  registerGoogleLoginRoutes(app);
  registerPlayReviewAuthRoutes(app);
  registerAccountLinkRoutes(app);
  const authRouter = createAuthRouter();
  const meRoute = authRouter.stack.find(layer => layer.route?.path === '/me' && layer.route.methods.get);
  if (!meRoute) throw new Error('Missing GET /me route');
  app.get('/api/xpot/me', ...authRouter.stack.filter(layer => !layer.route).map(layer => layer.handle),
    ...meRoute.route.stack.map((layer: { handle: RequestHandler }) => layer.handle));
  app.get('/test/session', (req, res) => {
    const session = req.session as typeof req.session & { userId?: string; isAdmin?: boolean; applicant?: unknown; marker?: boolean };
    const previousMarker = session.marker === true;
    session.marker = true;
    res.json({ id: req.sessionID, userId: session.userId ?? null, isAdmin: session.isAdmin ?? null, applicant: Boolean(session.applicant), previousMarker });
  });
});

beforeEach(() => {
  for (const [key, value] of Object.entries({
    GOOGLE_AUTH_ENABLED: 'true', GOOGLE_AUTH_PROJECT_ID: primaryProject, FIREBASE_API_KEY: 'public-primary-sdk-key',
    FIREBASE_AUTH_DOMAIN: `${primaryProject}.firebaseapp.com`, GOOGLE_WEB_CLIENT_ID: 'test.apps.googleusercontent.com',
    PLAY_REVIEW_AUTH_ENABLED: 'true', PLAY_REVIEW_AUTH_PROJECT_ID: reviewProject, PLAY_REVIEW_FIREBASE_API_KEY: 'public-review-sdk-key',
    PLAY_REVIEW_AUTH_DOMAIN: `${reviewProject}.firebaseapp.com`, PLAY_REVIEW_AUTH_SUBJECT: subject, PLAY_REVIEW_AUTH_EMAIL: email,
    PLAY_REVIEW_ORGANIZATION_ID: String(organizationId), PLAY_REVIEW_AUTH_USER_ID: userId,
  })) vi.stubEnv(key, value);
});

afterEach(() => vi.unstubAllEnvs());
afterAll(async () => { await state.db.close(); });

async function token(options: {
  audience?: string | string[];
  issuer?: string;
  sub?: string;
  email?: string;
  verified?: boolean;
  provider?: string;
  tenant?: string;
} = {}) {
  return new SignJWT({
    auth_time: Math.floor(Date.now() / 1000),
    email: options.email ?? email,
    email_verified: options.verified ?? true,
    phone_number: options.provider === 'phone' ? '+12015550123' : undefined,
    firebase: { sign_in_provider: options.provider ?? 'password', tenant: options.tenant },
  }).setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuer(options.issuer ?? `https://securetoken.google.com/${reviewProject}`)
    .setAudience(options.audience ?? reviewProject).setSubject(options.sub ?? subject)
    .setIssuedAt().setExpirationTime('1h').sign(privateKey);
}

function testClient(initialSession: Record<string, unknown> = {}) {
  const ip = `192.0.2.${++ipSequence}`;
  let sessionId = 0;
  let data = { ...initialSession };
  return async (method: string, path: string, body?: unknown, requestOrigin = origin) => {
    const routeHandlers = routes.get(`${method} ${path}`);
    if (!routeHandlers) throw new Error(`Missing test route ${method} ${path}`);
    const handlers = [requirePlayReviewSession, ...routeHandlers];
    const headers = { origin: requestOrigin, host: new URL(origin).host };
    const req = { body, headers, ip, protocol: 'https', get: (name: keyof typeof headers) => headers[name] } as unknown as Request;
    const attachSession = () => {
      req.sessionID = String(sessionId);
      req.session = Object.assign(data, {
        save(callback: () => void) { callback(); },
        regenerate(callback: () => void) {
          ++sessionId;
          data = {};
          attachSession();
          callback();
        },
        destroy(callback: () => void) {
          ++sessionId;
          data = {};
          Reflect.deleteProperty(req, 'session');
          callback();
        },
      }) as unknown as Request['session'];
    };
    attachSession();

    const result = { status: 200, body: undefined as any, clearedCookie: undefined as string | undefined };
    const res = {
      status(status: number) { result.status = status; return res; },
      json(value: unknown) { result.body = JSON.parse(JSON.stringify(value)); return res; },
      clearCookie(name: string) { result.clearedCookie = name; return res; },
    } as unknown as Response;
    async function invoke(index: number) {
      let next: Promise<void> | undefined;
      await handlers![index](req, res, (error?: unknown) => {
        if (error) throw error;
        next = invoke(index + 1);
      });
      await next;
    }
    await invoke(0);
    const { clearedCookie, ...response } = result;
    return clearedCookie ? { ...response, clearedCookie } : response;
  };
}

async function counts() {
  return (await query(`SELECT
    (SELECT count(*)::int FROM users) AS users,
    (SELECT count(*)::int FROM auth_google_identities) AS bindings,
    (SELECT count(*)::int FROM auth_access_requests) AS applications,
    (SELECT count(*)::int FROM sales_reps) AS reps`))[0];
}

describe('dedicated Play review identity', () => {
  it('advertises catalog mode only after the review session has passed the central guard', async () => {
    const anonymous = testClient();
    expect((await anonymous('GET', '/api/xpot/me')).status).toBe(401);
    const ordinary = testClient({ userId: ordinaryUserId });
    expect(await ordinary('GET', '/api/xpot/me', { reviewCatalogMode: true })).toMatchObject({
      status: 200, body: { reviewCatalogMode: false },
    });

    const review = testClient();
    expect((await review('POST', '/api/auth/play-review', { idToken: await token() })).status).toBe(200);
    const me = await review('GET', '/api/xpot/me');
    expect(me).toMatchObject({ status: 200, body: { reviewCatalogMode: true } });
    expect(me.body).not.toHaveProperty('playReview');
    expect(JSON.stringify(me.body)).not.toContain(subject);
    vi.stubEnv('PLAY_REVIEW_AUTH_ENABLED', 'false');
    expect(await review('GET', '/api/xpot/me')).toMatchObject({ status: 401, body: { code: 'unauthorized' } });
  });

  it('only discloses public Firebase config and fails closed for disabled or shared configuration', async () => {
    const client = testClient();
    const config = await client('GET', '/api/auth/phone/config');
    expect(config.body.playReview).toEqual({ projectId: reviewProject, apiKey: 'public-review-sdk-key', authDomain: `${reviewProject}.firebaseapp.com` });
    expect(JSON.stringify(config.body)).not.toContain(subject);
    expect(JSON.stringify(config.body)).not.toContain(email);
    expect(JSON.stringify(config.body)).not.toContain(userId);
    const idToken = await token();
    vi.stubEnv('PLAY_REVIEW_AUTH_PROJECT_ID', primaryProject);
    expect((await client('GET', '/api/auth/phone/config')).body.playReview).toBeUndefined();
    expect((await client('POST', '/api/auth/play-review', { idToken })).status).toBe(503);
    vi.stubEnv('PLAY_REVIEW_AUTH_PROJECT_ID', reviewProject);
    vi.stubEnv('PLAY_REVIEW_AUTH_ENABLED', 'false');
    expect((await client('GET', '/api/auth/phone/config')).body.playReview).toBeUndefined();
  });

  it('checks origin, exact JWT project, verified reviewer claims and signature before starting a session', async () => {
    const client = testClient();
    const initial = await counts();
    const signed = await token();
    const [header, claims, signature] = signed.split('.');
    const invalid = [
      await token({ audience: primaryProject }), await token({ audience: [reviewProject, primaryProject] }),
      await token({ issuer: `https://securetoken.google.com/${primaryProject}` }), await token({ sub: 'unapproved-uid' }),
      await token({ email: 'other@example.test' }), await token({ verified: false }), await token({ provider: 'google.com' }),
      await token({ provider: 'phone' }), await token({ tenant: 'unapproved-tenant' }),
      `${header}.${claims}.${signature[0] === 'a' ? 'b' : 'a'}${signature.slice(1)}`,
    ];
    expect((await client('POST', '/api/auth/play-review', { idToken: signed }, 'https://different.example.test')).status).toBe(403);
    for (const idToken of invalid) expect((await client('POST', '/api/auth/play-review', { idToken })).status).toBe(401);
    expect((await client('GET', '/test/session')).body).toMatchObject({ userId: null, applicant: false });
    expect(await counts()).toEqual(initial);
  });

  it('requires the existing non-admin account, exact binding and sole active demo membership', async () => {
    const client = testClient();
    const idToken = await token();
    const previous = await client('GET', '/test/session');
    const initial = await counts();
    const reject = async () => expect(await client('POST', '/api/auth/play-review', { idToken })).toMatchObject({ status: 401, body: { code: 'invalid_token' } });

    await query(`DELETE FROM auth_google_identities WHERE user_id=$1`, [userId]);
    await reject();
    expect(await counts()).toEqual({ ...initial, bindings: initial.bindings - 1 });
    await query(`INSERT INTO auth_google_identities (project_id,subject,user_id,provider,email) VALUES ($1,$2,$3,'password',$4)`,
      [reviewProject, subject, userId, email]);
    await query(`UPDATE auth_google_identities SET email='mismatch@example.test' WHERE user_id=$1`, [userId]);
    await reject();
    await query(`UPDATE auth_google_identities SET email=$1 WHERE user_id=$2`, [email, userId]);
    await query(`UPDATE auth_google_identities SET provider='google.com' WHERE user_id=$1`, [userId]);
    await reject();
    await query(`UPDATE auth_google_identities SET provider='password' WHERE user_id=$1`, [userId]);
    await query(`UPDATE users SET is_admin=true WHERE id=$1`, [userId]);
    await reject();
    await query(`UPDATE users SET is_admin=false WHERE id=$1`, [userId]);
    await query(`UPDATE sales_reps SET is_active=false, blocked_at=now() WHERE id=$1`, [repId]);
    await reject();
    await query(`UPDATE sales_reps SET is_active=true, blocked_at=NULL WHERE id=$1`, [repId]);
    await query(`UPDATE organization_memberships SET role='admin' WHERE rep_id=$1`, [repId]);
    await reject();
    await query(`UPDATE organization_memberships SET role='member' WHERE rep_id=$1`, [repId]);
    await query(`INSERT INTO organization_memberships (organization_id,rep_id,role) SELECT id,$1,'member' FROM organizations WHERE slug='xpot-company'`, [repId]);
    await reject();
    await query(`DELETE FROM organization_memberships WHERE rep_id=$1 AND organization_id<>$2`, [repId, organizationId]);
    vi.stubEnv('PLAY_REVIEW_ORGANIZATION_ID', String(organizationId + 1));
    await reject();
    vi.stubEnv('PLAY_REVIEW_ORGANIZATION_ID', String(organizationId));

    expect((await client('GET', '/test/session')).body).toMatchObject({ id: previous.body.id, userId: null, applicant: false });
    expect(await counts()).toEqual(initial);
    const response = await client('POST', '/api/auth/play-review', { idToken: await token({ email: email.toUpperCase() }) });
    expect(response).toEqual({ status: 200, body: { status: 'active' } });
    const authenticated = (await client('GET', '/test/session')).body;
    expect(authenticated).toMatchObject({ userId, isAdmin: false, applicant: false, previousMarker: false });
    expect(authenticated.id).not.toBe(previous.body.id);
    expect((await client('GET', '/test/session')).body).toMatchObject({ id: authenticated.id, userId, previousMarker: true });
    expect(await counts()).toEqual(initial);

    expect((await client('GET', '/api/auth/sign-in-methods')).body).toEqual({ phone: null, google: [], canLink: false });
    expect(await client('POST', '/api/auth/sign-in-methods', { idToken })).toMatchObject({ status: 403, body: { code: 'review_identity_managed' } });
    expect(await client('DELETE', '/api/auth/sign-in-methods/google')).toMatchObject({ status: 403, body: { code: 'review_identity_managed' } });
  });

  it('revokes a previously valid session when its authorization changes', async () => {
    const idToken = await token();
    const login = async () => {
      const client = testClient();
      expect((await client('POST', '/api/auth/play-review', { idToken })).status).toBe(200);
      return client;
    };
    const assertRevoked = async (client: ReturnType<typeof testClient>) => {
      const before = await counts();
      expect(await client('POST', '/api/auth/sign-in-methods', { idToken })).toEqual({
        status: 401, body: { code: 'unauthorized' }, clearedCookie: 'connect.sid',
      });
      expect((await client('GET', '/test/session')).body).toMatchObject({ userId: null, applicant: false });
      expect(await counts()).toEqual(before);
    };

    const disabled = await login();
    vi.stubEnv('PLAY_REVIEW_AUTH_ENABLED', 'false');
    await assertRevoked(disabled);
    vi.stubEnv('PLAY_REVIEW_AUTH_ENABLED', 'true');

    const unbound = await login();
    await query('DELETE FROM auth_google_identities WHERE user_id=$1', [userId]);
    await assertRevoked(unbound);
    await query(`INSERT INTO auth_google_identities (project_id,subject,user_id,provider,email) VALUES ($1,$2,$3,'password',$4)`,
      [reviewProject, subject, userId, email]);

    const changedRole = await login();
    await query(`UPDATE organization_memberships SET role='admin' WHERE rep_id=$1`, [repId]);
    await assertRevoked(changedRole);
    await query(`UPDATE organization_memberships SET role='member' WHERE rep_id=$1`, [repId]);

    const expanded = await login();
    await query(`INSERT INTO organization_memberships (organization_id,rep_id,role) SELECT id,$1,'member' FROM organizations WHERE slug='xpot-company'`, [repId]);
    await assertRevoked(expanded);
    await query('DELETE FROM organization_memberships WHERE rep_id=$1 AND organization_id<>$2', [repId, organizationId]);

    const extraMember = await login();
    const [other] = await query(`INSERT INTO users (id) VALUES ('test-other-review-user') RETURNING id`);
    const [otherRep] = await query(`INSERT INTO sales_reps (user_id,display_name) VALUES ($1,'Test other person') RETURNING id`, [other.id]);
    await query(`INSERT INTO organization_memberships (organization_id,rep_id) VALUES ($1,$2)`, [organizationId, otherRep.id]);
    await assertRevoked(extraMember);
    await query('DELETE FROM organization_memberships WHERE rep_id=$1', [otherRep.id]);
    await query('DELETE FROM sales_reps WHERE id=$1', [otherRep.id]);
    await query('DELETE FROM users WHERE id=$1', [other.id]);

    const linked = await login();
    await query(`INSERT INTO organization_links (producer_id,seller_id) SELECT $1,id FROM organizations WHERE slug='xpot-company'`, [organizationId]);
    await assertRevoked(linked);
    await query('DELETE FROM organization_links WHERE producer_id=$1', [organizationId]);

    const rotated = await login();
    vi.stubEnv('PLAY_REVIEW_AUTH_SUBJECT', 'changed-review-uid');
    await assertRevoked(rotated);
  });

  it('leaves ordinary sessions alone and refuses to use the reviewer as an ordinary account', async () => {
    const client = testClient({ userId: 'normal-user' });
    const querySpy = vi.spyOn(state.db, 'query');
    try {
      expect((await client('GET', '/test/session')).body.userId).toBe('normal-user');
      expect(querySpy).not.toHaveBeenCalled();
    } finally {
      querySpy.mockRestore();
    }
    const elevated = testClient({ userId, isAdmin: true, playReview: { projectId: reviewProject, subject, email, organizationId } });
    expect(await elevated('GET', '/test/session')).toEqual({ status: 401, body: { code: 'unauthorized' }, clearedCookie: 'connect.sid' });
    vi.stubEnv('PLAY_REVIEW_AUTH_ENABLED', 'false');
    const markerless = testClient({ userId });
    expect(await markerless('GET', '/test/session')).toEqual({ status: 401, body: { code: 'unauthorized' }, clearedCookie: 'connect.sid' });
    const save = vi.fn();
    const req = { session: { save } } as unknown as Request;
    await expect(startSession(req, { id: userId } as Parameters<typeof startSession>[1])).rejects.toThrow('Review session required');
    expect(save).not.toHaveBeenCalled();
  });

  it('preserves the primary Google and phone verification policy', async () => {
    const primary = { issuer: `https://securetoken.google.com/${primaryProject}`, audience: primaryProject };
    await expect(verifyGoogleIdentity(await token({ ...primary, provider: 'google.com' }))).resolves.toMatchObject({ provider: 'google.com' });
    await expect(verifyGoogleIdentity(await token({ ...primary, provider: 'phone' }))).resolves.toMatchObject({ provider: 'phone' });
    await expect(verifyGoogleIdentity(await token(primary))).rejects.toThrow();
    await expect(verifyGoogleIdentity(await token())).rejects.toThrow();

    const client = testClient();
    await query(`UPDATE users SET email=$1 WHERE id=$2`, [email, userId]);
    try {
      const idToken = await token({ ...primary, provider: 'google.com' });
      expect((await client('POST', '/api/auth/identity', { idToken })).status).toBe(401);
      expect((await client('GET', '/test/session')).body).toMatchObject({ userId: null, applicant: false });
    } finally {
      await query(`UPDATE users SET email=NULL WHERE id=$1`, [userId]);
    }
  });
});
