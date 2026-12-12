import { User } from './types';

export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const SESSION_STORAGE_KEY = 'guitart_session_v2';

export interface StoredSession {
  currentUser: User | null;
  activeRole: 'student' | 'admin' | 'guest';
  authSource?: 'firebase' | 'backend';
  loginAt?: number;
  expiresAt?: number;
}

export function createTimedSession(
  user: User,
  authSource: 'firebase' | 'backend',
  now: number = Date.now()
): StoredSession {
  return {
    currentUser: user,
    activeRole: user.role === 'admin' ? 'admin' : 'student',
    authSource,
    loginAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
}

export function isSessionExpired(
  session: StoredSession | null | undefined,
  now: number = Date.now()
): boolean {
  if (!session || !session.currentUser) return true;
  if (typeof session.expiresAt !== 'number' || !Number.isFinite(session.expiresAt)) {
    return true;
  }
  return now >= session.expiresAt;
}

export function getRemainingSessionMs(
  session: StoredSession | null | undefined,
  now: number = Date.now()
): number {
  if (isSessionExpired(session, now)) return 0;
  return Math.max(0, (session!.expiresAt as number) - now);
}

/**
 * Updates cached user fields while strictly preserving the original 24-hour login expiry.
 */
export function updateSessionUserPreservingExpiry(
  existing: StoredSession | null | undefined,
  updatedUser: User,
  fallbackAuthSource?: 'firebase' | 'backend',
  now: number = Date.now()
): StoredSession {
  const loginAt =
    typeof existing?.loginAt === 'number' && Number.isFinite(existing.loginAt)
      ? existing.loginAt
      : now;
  const expiresAt =
    typeof existing?.expiresAt === 'number' && Number.isFinite(existing.expiresAt)
      ? existing.expiresAt
      : loginAt + SESSION_TTL_MS;

  return {
    currentUser: updatedUser,
    activeRole: updatedUser.role === 'admin' ? 'admin' : 'student',
    authSource: existing?.authSource || fallbackAuthSource,
    loginAt,
    expiresAt,
  };
}

/**
 * Resolves whether a restored Firebase Auth user is still within the 24-hour session window.
 */
export function resolveFirebaseSessionExpiry(
  existing: StoredSession | null | undefined,
  firebaseLastSignInTime?: string | null,
  now: number = Date.now()
): { expired: boolean; loginAt?: number; expiresAt?: number } {
  if (existing && typeof existing.expiresAt === 'number' && Number.isFinite(existing.expiresAt)) {
    if (now >= existing.expiresAt) {
      return { expired: true };
    }
    return {
      expired: false,
      loginAt: existing.loginAt ?? existing.expiresAt - SESSION_TTL_MS,
      expiresAt: existing.expiresAt,
    };
  }

  if (firebaseLastSignInTime) {
    const parsed = Date.parse(firebaseLastSignInTime);
    if (Number.isFinite(parsed)) {
      const expiresAt = parsed + SESSION_TTL_MS;
      if (now >= expiresAt) {
        return { expired: true };
      }
      return { expired: false, loginAt: parsed, expiresAt };
    }
  }

  return { expired: true };
}
