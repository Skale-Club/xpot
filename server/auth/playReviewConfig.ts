export function configuredPlayReviewUserId(env: NodeJS.ProcessEnv = process.env) {
  return env.PLAY_REVIEW_AUTH_USER_ID?.trim() || undefined;
}

export function playReviewAuthConfig(env: NodeJS.ProcessEnv = process.env) {
  if (env.PLAY_REVIEW_AUTH_ENABLED !== 'true') return null;

  const projectId = env.PLAY_REVIEW_AUTH_PROJECT_ID?.trim();
  const apiKey = env.PLAY_REVIEW_FIREBASE_API_KEY?.trim();
  const authDomain = env.PLAY_REVIEW_AUTH_DOMAIN?.trim();
  const subject = env.PLAY_REVIEW_AUTH_SUBJECT?.trim();
  const userId = configuredPlayReviewUserId(env);
  const email = env.PLAY_REVIEW_AUTH_EMAIL?.trim().toLowerCase();
  const org = env.PLAY_REVIEW_ORGANIZATION_ID;
  const organizationId = Number(org);
  const primaryProjectId = env.GOOGLE_AUTH_PROJECT_ID?.trim();

  if (!projectId || !primaryProjectId || projectId === primaryProjectId || !apiKey || !authDomain
    || !subject || subject.length > 128 || !email || !/^[^\s@]+@[^\s@]+$/.test(email)
    || !userId || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(userId)
    || !org || !/^[1-9]\d*$/.test(org) || !Number.isSafeInteger(organizationId) || organizationId > 2_147_483_647) {
    return null;
  }

  return { projectId, apiKey, authDomain, subject, email, organizationId, userId };
}

export type PlayReviewAuthConfig = NonNullable<ReturnType<typeof playReviewAuthConfig>>;
type PlayReviewSession = Pick<PlayReviewAuthConfig, 'projectId' | 'subject' | 'email' | 'organizationId'>;

declare module 'express-session' {
  interface SessionData {
    playReview?: PlayReviewSession;
  }
}

export function matchesPlayReviewSession(marker: PlayReviewSession | undefined, config: PlayReviewAuthConfig): boolean {
  return Boolean(marker && marker.projectId === config.projectId && marker.subject === config.subject
    && marker.email === config.email && marker.organizationId === config.organizationId);
}

export function publicPlayReviewAuthConfig() {
  const config = playReviewAuthConfig();
  if (!config) return undefined;
  const { projectId, apiKey, authDomain } = config;
  return { projectId, apiKey, authDomain };
}
