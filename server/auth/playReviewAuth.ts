import type { Express, NextFunction, Request, Response } from 'express';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { organizationMemberships, organizations, salesReps, users } from '#shared/schema.js';
import { db } from '../db.js';
import { normalizeIpKey, rateLimit } from '../tags/rateLimit.js';
import { verifyFirebaseToken } from './googleIdentity.js';
import { regenerateSession, startSession } from './phoneAuth.js';
import { configuredPlayReviewUserId, matchesPlayReviewSession, playReviewAuthConfig, type PlayReviewAuthConfig } from './playReviewConfig.js';
import { isSameAuthOrigin } from './sameOrigin.js';

async function verifyPlayReviewer(token: string, config: PlayReviewAuthConfig) {
  const claims = await verifyFirebaseToken(token, config.projectId);
  const firebase = claims.firebase as { sign_in_provider?: unknown; tenant?: unknown } | undefined;
  return firebase?.sign_in_provider === 'password' && firebase.tenant === undefined
    && claims.aud === config.projectId && claims.sub === config.subject
    && claims.email_verified === true && typeof claims.email === 'string'
    && claims.email.toLowerCase() === config.email;
}

async function findPlayReviewer(config: PlayReviewAuthConfig) {
  const [match] = await db.select({ user: users }).from(users)
    .innerJoin(salesReps, eq(salesReps.userId, users.id))
    .innerJoin(organizationMemberships, eq(organizationMemberships.repId, salesReps.id))
    .innerJoin(organizations, eq(organizations.id, organizationMemberships.organizationId))
    .where(and(
      eq(users.id, config.userId), eq(users.isAdmin, false), isNull(users.email), isNull(users.phone),
      eq(salesReps.role, 'rep'), eq(salesReps.isActive, true), isNull(salesReps.blockedAt), isNull(salesReps.deletedAt),
      eq(organizationMemberships.role, 'member'), eq(organizationMemberships.isActive, true), isNull(organizationMemberships.blockedAt),
      eq(organizations.id, config.organizationId), eq(organizations.slug, 'xpot-play-review'), eq(organizations.isActive, true),
      eq(organizations.distribution, 'own'), eq(organizations.printsOwnPieces, false),
      sql`EXISTS (SELECT 1 FROM auth_google_identities g WHERE g.user_id=${users.id}
        AND g.project_id=${config.projectId} AND g.subject=${config.subject} AND g.provider='password'
        AND lower(g.email)=${config.email})`,
      sql`(SELECT count(*) FROM auth_google_identities g WHERE g.user_id=${users.id}) = 1`,
      sql`(SELECT count(*) FROM organization_memberships m WHERE m.rep_id=${salesReps.id}) = 1`,
      sql`(SELECT count(*) FROM organization_memberships m WHERE m.organization_id=${organizations.id}) = 1`,
      sql`NOT EXISTS (SELECT 1 FROM organization_links l WHERE l.producer_id=${organizations.id} OR l.seller_id=${organizations.id})`,
    )).limit(1);
  return match?.user ?? null;
}

export async function requirePlayReviewSession(req: Request, res: Response, next: NextFunction) {
  const session = req.session as (Request['session'] & { userId?: string; isAdmin?: boolean }) | undefined;
  if (!session || (!session.playReview && (!session.userId || session.userId !== configuredPlayReviewUserId()))) return next();

  const config = playReviewAuthConfig();
  try {
    if (config && session.userId === config.userId && session.isAdmin === false && matchesPlayReviewSession(session.playReview, config)
      && await findPlayReviewer(config)) return next();
  } catch {
    console.error('[play-review] Session revalidation failed');
  }

  await new Promise<void>((resolve, reject) => session.destroy(error => error ? reject(error) : resolve()))
    .catch(() => console.error('[play-review] Session revocation failed'));
  res.clearCookie('connect.sid');
  return res.status(401).json({ code: 'unauthorized' });
}

export function registerPlayReviewAuthRoutes(app: Express) {
  app.post('/api/auth/play-review', async (req, res) => {
    try {
      if (!isSameAuthOrigin(req)) return res.status(403).json({ code: 'origin_denied' });
      if (rateLimit(`play-review:${normalizeIpKey(req.ip)}`, { limit: 30, windowMs: 15 * 60_000 })) {
        return res.status(429).json({ code: 'rate_limited', retryAfter: 900 });
      }
      const config = playReviewAuthConfig();
      if (!config) return res.status(503).json({ code: 'auth_unavailable' });
      const token = req.body?.idToken;
      if (typeof token !== 'string' || !token || token.length > 16_384) return res.status(400).json({ code: 'invalid_token' });
      const verified = await verifyPlayReviewer(token, config).catch(() => false);
      if (!verified) return res.status(401).json({ code: 'invalid_token' });
      const user = await findPlayReviewer(config);
      if (!user) return res.status(401).json({ code: 'invalid_token' });

      await regenerateSession(req);
      const { projectId, subject, email, organizationId } = config;
      req.session.playReview = { projectId, subject, email, organizationId };
      await startSession(req, user);
      return res.json({ status: 'active' });
    } catch {
      console.error('[play-review] Account/session verification failed');
      return res.status(500).json({ code: 'auth_unavailable' });
    }
  });
}
