import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { and, eq, gt } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { profiles, userRoles, userSessions } from '../db/schema.ts';
import { hashSessionToken } from '../server/security.ts';

export type AppRole = 'farmer' | 'provider' | 'admin';

export const AUTHORIZED_ADMIN_EMAILS = new Set<string>([
  'mtmaruthi200575@gmail.com',
]);

export interface AppUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  preferredLanguage: string;
  location: string | null;
  district: string;
  status: string;
  onboardingCompleted: boolean;
  role: AppRole;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  appUser?: AppUser;
  sessionTokenHash?: string;
}

function normalizeRole(role: string | null | undefined): AppRole {
  if (role === 'admin' || role === 'provider' || role === 'farmer') return role;
  return 'farmer';
}

export const requireFirebaseAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    req.firebaseUser = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
  }
};

export async function loadAppUserByUid(uid: string): Promise<AppUser | null> {
  const rows = await db
    .select({
      id: profiles.id,
      uid: profiles.uid,
      email: profiles.email,
      fullName: profiles.fullName,
      phone: profiles.phone,
      avatarUrl: profiles.avatarUrl,
      preferredLanguage: profiles.preferredLanguage,
      location: profiles.location,
      district: profiles.district,
      status: profiles.status,
      onboardingCompleted: profiles.onboardingCompleted,
      role: userRoles.role,
    })
    .from(profiles)
    .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
    .where(eq(profiles.uid, uid))
    .limit(1);

  if (rows.length === 0) return null;
  const row = rows[0];
  return { ...row, role: normalizeRole(row.role) };
}

export async function loadAppUserById(id: number): Promise<AppUser | null> {
  const rows = await db
    .select({
      id: profiles.id,
      uid: profiles.uid,
      email: profiles.email,
      fullName: profiles.fullName,
      phone: profiles.phone,
      avatarUrl: profiles.avatarUrl,
      preferredLanguage: profiles.preferredLanguage,
      location: profiles.location,
      district: profiles.district,
      status: profiles.status,
      onboardingCompleted: profiles.onboardingCompleted,
      role: userRoles.role,
    })
    .from(profiles)
    .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
    .where(eq(profiles.id, id))
    .limit(1);

  if (rows.length === 0) return null;
  const row = rows[0];
  return { ...row, role: normalizeRole(row.role) };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Please sign in to continue.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
    return;
  }

  // Server-issued session token (email/password login)
  if (token.startsWith('dm_')) {
    try {
      const tokenHash = hashSessionToken(token);
      const sessionRows = await db
        .select({
          userId: userSessions.userId,
        })
        .from(userSessions)
        .where(
          and(
            eq(userSessions.tokenHash, tokenHash),
            gt(userSessions.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (sessionRows.length === 0) {
        res.status(401).json({ error: 'Unauthorized: Session expired. Please log in again.' });
        return;
      }

      const user = await loadAppUserById(sessionRows[0].userId);
      if (!user) {
        res.status(401).json({ error: 'Unauthorized: Account not found.' });
        return;
      }
      if (user.status !== 'active') {
        res.status(403).json({
          error: 'Your account has been suspended. Please contact platform support.',
          code: 'ACCOUNT_SUSPENDED',
        });
        return;
      }

      req.appUser = user;
      req.sessionTokenHash = tokenHash;
      next();
    } catch (error) {
      console.error('Session verification error:', error);
      res.status(500).json({ error: 'Authentication verification failed.' });
    }
    return;
  }

  // Firebase Google ID token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const user = await loadAppUserByUid(decoded.uid);
    if (!user) {
      res.status(403).json({ error: 'Account profile not initialized. Please sign in again.' });
      return;
    }
    if (user.status !== 'active') {
      res.status(403).json({
        error: 'Your account has been suspended. Please contact platform support.',
        code: 'ACCOUNT_SUSPENDED',
      });
      return;
    }
    req.appUser = user;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
  }
};

export const requireRole = (allowed: AppRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.appUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (!allowed.includes(req.appUser.role)) {
      res.status(403).json({ error: 'Forbidden: You do not have permission for this resource.' });
      return;
    }
    next();
  };
};
