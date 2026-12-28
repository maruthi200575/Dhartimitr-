import crypto from 'crypto';
import { Router } from 'express';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, describeDatabaseError } from '../../db/index.ts';
import {
  farmerProfiles,
  profiles,
  providerProfiles,
  userRoles,
  userSessions,
} from '../../db/schema.ts';
import {
  AUTHORIZED_ADMIN_EMAILS,
  loadAppUserById,
  loadAppUserByUid,
  requireAuth,
  requireFirebaseAuth,
  type AuthRequest,
} from '../../middleware/auth.ts';
import {
  createRateLimiter,
  createSessionToken,
  hashPassword,
  hashSessionToken,
  normalizePhone,
  verifyPassword,
} from '../security.ts';

export const authRouter = Router();

const checkAuthRateLimit = createRateLimiter(25, 15 * 60 * 1000);

const registerSchema = z.object({
  role: z.enum(['farmer', 'provider']), // Admin self-registration strictly disallowed
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(7).max(24),
  password: z.string().min(8).max(128),
  district: z.string().trim().min(2).max(80).default('Bengaluru Rural'),
  location: z.string().trim().max(200).optional().default(''),
  preferredLanguage: z.enum(['en', 'kn', 'hi', 'mr', 'te']).default('en'),
  businessName: z.string().trim().max(140).optional(),
  address: z.string().trim().max(240).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(180),
  password: z.string().min(1).max(128),
  expectedRole: z.enum(['farmer', 'provider', 'admin']).optional(),
  rememberMe: z.boolean().optional().default(false),
});

const forgotSchema = z.object({
  email: z.string().trim().email().max(180),
});

const onboardingSchema = z.object({
  role: z.enum(['farmer', 'provider']), // Strictly disallow 'admin' self-selection
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(24).optional().default(''),
  district: z.string().trim().min(2).max(80).default('Bengaluru Rural'),
  location: z.string().trim().max(160).optional().default(''),
  preferredLanguage: z.enum(['en', 'kn', 'hi', 'mr', 'te']).default('en'),
  businessName: z.string().trim().max(140).optional(),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(24).optional(),
  district: z.string().trim().min(2).max(80).optional(),
  location: z.string().trim().max(160).optional(),
  preferredLanguage: z.enum(['en', 'kn', 'hi', 'mr', 'te']).optional(),
  village: z.string().trim().max(120).optional(),
  totalLandArea: z.number().nonnegative().optional(),
  preferredUnit: z.enum(['acre', 'hectare']).optional(),
  primaryCropSlug: z
    .enum(['rice', 'tomato', 'maize', 'cotton', 'ragi', 'sugarcane'])
    .optional(),
});

async function loadRoleProfiles(userId: number, role: string) {
  let farmerProfile = null;
  let providerProfile = null;
  if (role === 'farmer') {
    const rows = await db
      .select()
      .from(farmerProfiles)
      .where(eq(farmerProfiles.userId, userId))
      .limit(1);
    farmerProfile = rows[0] ?? null;
  } else if (role === 'provider') {
    const rows = await db
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.userId, userId))
      .limit(1);
    providerProfile = rows[0] ?? null;
  }
  return { farmerProfile, providerProfile };
}

async function issueServerSession(userId: number, rememberMe: boolean): Promise<string> {
  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);
  const ttlMs = (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000;
  await db.insert(userSessions).values({
    tokenHash,
    userId,
    rememberMe,
    expiresAt: new Date(Date.now() + ttlMs),
  });
  return token;
}

// --- Server-Side Email/Password Registration (Farmer or Service Provider ONLY) ---
authRouter.post('/register', async (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthRateLimit(`register:${ip}`)) {
    res.status(429).json({ error: 'Too many registration attempts. Please try again later.' });
    return;
  }

  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please fill all required fields. Password must be at least 8 characters.',
      });
      return;
    }

    const data = parsed.data;
    const email = data.email.toLowerCase();

    if (AUTHORIZED_ADMIN_EMAILS.has(email)) {
      res.status(403).json({
        error: 'Administrator accounts cannot be created via public registration.',
      });
      return;
    }

    if (data.role === 'provider' && (!data.businessName || data.businessName.trim().length < 2)) {
      res.status(400).json({ error: 'Please enter your business or shop name.' });
      return;
    }

    const existing = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(sql`LOWER(${profiles.email}) = ${email}`)
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({
        error: 'An account with this email already exists. Please log in instead.',
      });
      return;
    }

    const passwordHash = await hashPassword(data.password);
    const localUid = `local_${crypto.randomUUID()}`;

    const [created] = await db
      .insert(profiles)
      .values({
        uid: localUid,
        email,
        fullName: data.fullName,
        phone: data.phone,
        preferredLanguage: data.preferredLanguage,
        district: data.district,
        location: data.location || data.district,
        status: 'active',
        onboardingCompleted: true,
        passwordHash,
      })
      .returning({ id: profiles.id });

    await db.insert(userRoles).values({
      userId: created.id,
      role: data.role,
    });

    if (data.role === 'farmer') {
      await db.insert(farmerProfiles).values({
        userId: created.id,
        district: data.district,
        village: data.location || data.district,
      });
    } else {
      await db.insert(providerProfiles).values({
        userId: created.id,
        businessName: data.businessName!.trim(),
        district: data.district,
        address: data.address?.trim() || data.location || data.district,
        phone: data.phone,
        email,
        verificationStatus: 'pending',
      });
    }

    const token = await issueServerSession(created.id, false);
    const appUser = await loadAppUserById(created.id);
    if (!appUser) {
      res.status(500).json({ error: 'Unable to initialize your account.' });
      return;
    }
    const { farmerProfile, providerProfile } = await loadRoleProfiles(appUser.id, appUser.role);

    res.status(201).json({
      token,
      user: appUser,
      farmerProfile,
      providerProfile,
    });
  } catch (error) {
    console.error('Email/password register error:', error);
    const dbErr = describeDatabaseError(error);
    if (dbErr) {
      res.status(dbErr.status).json({ error: dbErr.message });
      return;
    }
    res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
  }
});

// --- Server-Side Email/Phone + Password Login ---
authRouter.post('/login', async (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthRateLimit(`login:${ip}`)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
    return;
  }

  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter your email/phone number and password.' });
      return;
    }

    const { identifier, password, expectedRole, rememberMe } = parsed.data;
    const isEmail = identifier.includes('@');
    let matchedRows: Array<{
      id: number;
      email: string;
      status: string;
      passwordHash: string | null;
      role: string | null;
    }> = [];

    if (isEmail) {
      const normalizedEmail = identifier.toLowerCase();
      matchedRows = await db
        .select({
          id: profiles.id,
          email: profiles.email,
          status: profiles.status,
          passwordHash: profiles.passwordHash,
          role: userRoles.role,
        })
        .from(profiles)
        .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
        .where(sql`LOWER(${profiles.email}) = ${normalizedEmail}`)
        .limit(1);
    } else {
      const targetDigits = normalizePhone(identifier);
      if (targetDigits.length < 7) {
        res.status(400).json({ error: 'Please enter a valid email address or phone number.' });
        return;
      }
      matchedRows = await db
        .select({
          id: profiles.id,
          email: profiles.email,
          status: profiles.status,
          passwordHash: profiles.passwordHash,
          role: userRoles.role,
        })
        .from(profiles)
        .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
        .where(
          sql`RIGHT(REGEXP_REPLACE(COALESCE(${profiles.phone}, ''), '\\D', '', 'g'), 10) = ${targetDigits}`,
        )
        .limit(1);
    }

    if (matchedRows.length === 0) {
      res.status(401).json({ error: 'Invalid credentials. Please check your details and try again.' });
      return;
    }

    const candidate = matchedRows[0];
    if (!candidate.passwordHash) {
      res.status(401).json({
        error: 'This account uses Google Sign-In. Please click "Continue with Google" below.',
      });
      return;
    }

    const validPassword = await verifyPassword(password, candidate.passwordHash);
    if (!validPassword) {
      res.status(401).json({ error: 'Invalid credentials. Please check your details and try again.' });
      return;
    }

    if (candidate.status !== 'active') {
      res.status(403).json({
        error: 'Your account has been suspended. Please contact platform support.',
        code: 'ACCOUNT_SUSPENDED',
      });
      return;
    }

    const actualRole = candidate.role === 'admin' || candidate.role === 'provider'
      ? candidate.role
      : 'farmer';

    if (expectedRole === 'admin' && actualRole !== 'admin') {
      res.status(403).json({
        error: 'This account is not authorized for Admin access. Please select Farmer or Service Provider.',
      });
      return;
    }

    if (expectedRole && expectedRole !== 'admin' && actualRole !== expectedRole) {
      const label = actualRole === 'admin' ? 'Admin' : actualRole === 'provider' ? 'Service Provider' : 'Farmer';
      res.status(403).json({
        error: `This account is registered as ${label}. Please select the ${label} role card to sign in.`,
      });
      return;
    }

    const token = await issueServerSession(candidate.id, rememberMe);
    const appUser = await loadAppUserById(candidate.id);
    if (!appUser) {
      res.status(500).json({ error: 'Unable to load account profile.' });
      return;
    }
    const { farmerProfile, providerProfile } = await loadRoleProfiles(appUser.id, appUser.role);

    res.json({
      token,
      user: appUser,
      farmerProfile,
      providerProfile,
    });
  } catch (error) {
    console.error('Login error:', error);
    const dbErr = describeDatabaseError(error);
    if (dbErr) {
      res.status(dbErr.status).json({ error: dbErr.message });
      return;
    }
    res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
});

// --- Server-Side Logout (Revokes Session Token) ---
authRouter.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer dm_')) {
      const token = authHeader.slice('Bearer '.length).trim();
      if (token) {
        const tokenHash = hashSessionToken(token);
        await db.delete(userSessions).where(eq(userSessions.tokenHash, tokenHash));
      }
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.json({ success: true });
  }
});

// --- Forgot Password Guidance (honest; no fake email sending) ---
authRouter.post('/forgot-password', async (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthRateLimit(`forgot:${ip}`)) {
    res.status(429).json({ error: 'Too many requests. Please wait a few minutes.' });
    return;
  }
  const parsed = forgotSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  res.json({
    message:
      'If you signed up with Google, reset your password through Google Account Recovery. For email/password accounts, please contact the DhartiMitr administrator for assistance until automated email delivery is configured.',
  });
});

// --- Sync Firebase Google Auth user with PostgreSQL profile & authoritative role ---
authRouter.post('/sync', requireFirebaseAuth, async (req: AuthRequest, res) => {
  try {
    const fbUser = req.firebaseUser!;
    const email = (fbUser.email ?? '').trim().toLowerCase();
    if (!email) {
      res.status(400).json({ error: 'Your Google account did not share an email address.' });
      return;
    }
    const isEmailVerified = fbUser.email_verified !== false;
    const isAuthorizedAdmin = isEmailVerified && AUTHORIZED_ADMIN_EMAILS.has(email);

    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, fbUser.uid))
      .limit(1);

    let profileRow;
    if (existing.length === 0) {
      // Only link to an existing email/password account when the email is verified
      const byEmail = isEmailVerified
        ? await db
            .select()
            .from(profiles)
            .where(sql`LOWER(${profiles.email}) = ${email}`)
            .limit(1)
        : [];

      if (byEmail.length > 0) {
        const updated = await db
          .update(profiles)
          .set({
            uid: fbUser.uid,
            avatarUrl: fbUser.picture || byEmail[0].avatarUrl,
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, byEmail[0].id))
          .returning();
        profileRow = updated[0];
      } else {
        const inserted = await db
          .insert(profiles)
          .values({
            uid: fbUser.uid,
            email,
            fullName: fbUser.name || email.split('@')[0] || 'DhartiMitr User',
            avatarUrl: fbUser.picture || '',
            preferredLanguage: 'en',
            district: 'Bengaluru Rural',
            status: 'active',
            onboardingCompleted: isAuthorizedAdmin,
          })
          .onConflictDoNothing({ target: profiles.uid })
          .returning();

        if (inserted.length > 0) {
          profileRow = inserted[0];
        } else {
          // Concurrent /sync created the profile row first; fetch it safely
          const refetch = await db
            .select()
            .from(profiles)
            .where(eq(profiles.uid, fbUser.uid))
            .limit(1);
          if (refetch.length === 0) {
            throw new Error('Unable to initialize profile after concurrent sync.');
          }
          profileRow = refetch[0];
        }

        await db
          .insert(userRoles)
          .values({
            userId: profileRow.id,
            role: isAuthorizedAdmin ? 'admin' : 'farmer',
          })
          .onConflictDoNothing();

        if (!isAuthorizedAdmin) {
          await db
            .insert(farmerProfiles)
            .values({
              userId: profileRow.id,
              district: 'Bengaluru Rural',
            })
            .onConflictDoNothing();
        }
      }
    } else {
      profileRow = existing[0];
      const updated = await db
        .update(profiles)
        .set({
          email,
          avatarUrl: fbUser.picture || profileRow.avatarUrl,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, profileRow.id))
        .returning();
      profileRow = updated[0];
    }

    if (isAuthorizedAdmin) {
      await db
        .insert(userRoles)
        .values({ userId: profileRow.id, role: 'admin' })
        .onConflictDoUpdate({
          target: userRoles.userId,
          set: { role: 'admin' },
        });
      if (!profileRow.onboardingCompleted) {
        await db
          .update(profiles)
          .set({ onboardingCompleted: true })
          .where(eq(profiles.id, profileRow.id));
      }
    }

    const appUser = await loadAppUserByUid(fbUser.uid);
    if (!appUser) {
      res.status(500).json({ error: 'Unable to load account profile.' });
      return;
    }

    res.json({
      user: appUser,
      suspended: appUser.status !== 'active',
    });
  } catch (error) {
    console.error('Auth sync error:', error);
    const dbErr = describeDatabaseError(error);
    if (dbErr) {
      res.status(dbErr.status).json({ error: dbErr.message });
      return;
    }
    res.status(500).json({ error: 'Failed to synchronize account. Please try again.' });
  }
});

// One-time role onboarding (Farmer or Service Provider ONLY; Admin prohibited)
authRouter.post('/onboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    if (user.role === 'admin') {
      res.json({ user });
      return;
    }
    if (user.onboardingCompleted) {
      res.status(409).json({
        error: 'Role selection is already completed. Users cannot modify their own roles.',
      });
      return;
    }

    const parsed = onboardingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please complete all required onboarding details.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const data = parsed.data;

    await db
      .update(profiles)
      .set({
        fullName: data.fullName,
        phone: data.phone,
        district: data.district,
        location: data.location,
        preferredLanguage: data.preferredLanguage,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, user.id));

    await db
      .insert(userRoles)
      .values({ userId: user.id, role: data.role })
      .onConflictDoUpdate({
        target: userRoles.userId,
        set: { role: data.role },
      });

    if (data.role === 'farmer') {
      await db
        .insert(farmerProfiles)
        .values({
          userId: user.id,
          district: data.district,
          village: data.location,
        })
        .onConflictDoNothing();
    } else if (data.role === 'provider') {
      await db
        .insert(providerProfiles)
        .values({
          userId: user.id,
          businessName: data.businessName?.trim() || `${data.fullName} Agri Services`,
          district: data.district,
          address: data.location || data.district,
          phone: data.phone,
          email: user.email,
          verificationStatus: 'pending',
        })
        .onConflictDoNothing();
    }

    const refreshed = await loadAppUserById(user.id);
    res.json({ user: refreshed });
  } catch (error) {
    console.error('Onboarding failed:', error);
    res.status(500).json({ error: 'Unable to complete registration. Please try again.' });
  }
});

// Get authenticated user profile + role-specific details
authRouter.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { farmerProfile, providerProfile } = await loadRoleProfiles(user.id, user.role);
    res.json({ user, farmerProfile, providerProfile });
  } catch (error) {
    console.error('Failed to fetch profile:', error);
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

// Update user profile (NEVER modifies role or account status)
authRouter.patch('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile fields.' });
      return;
    }

    const data = parsed.data;
    const profilePatch: Record<string, unknown> = { updatedAt: new Date() };
    if (data.fullName !== undefined) profilePatch.fullName = data.fullName;
    if (data.phone !== undefined) profilePatch.phone = data.phone;
    if (data.district !== undefined) profilePatch.district = data.district;
    if (data.location !== undefined) profilePatch.location = data.location;
    if (data.preferredLanguage !== undefined) {
      profilePatch.preferredLanguage = data.preferredLanguage;
    }

    await db.update(profiles).set(profilePatch).where(eq(profiles.id, user.id));

    if (
      user.role === 'farmer' &&
      (data.village !== undefined ||
        data.totalLandArea !== undefined ||
        data.preferredUnit !== undefined ||
        data.primaryCropSlug !== undefined ||
        data.district !== undefined)
    ) {
      await db
        .insert(farmerProfiles)
        .values({
          userId: user.id,
          village: data.village ?? '',
          district: data.district ?? user.district,
          totalLandArea: data.totalLandArea ?? 0,
          preferredUnit: data.preferredUnit ?? 'acre',
          primaryCropSlug: data.primaryCropSlug ?? 'rice',
        })
        .onConflictDoUpdate({
          target: farmerProfiles.userId,
          set: {
            village: data.village,
            district: data.district ?? user.district,
            totalLandArea: data.totalLandArea,
            preferredUnit: data.preferredUnit,
            primaryCropSlug: data.primaryCropSlug,
            updatedAt: new Date(),
          },
        });
    }

    const refreshed = await loadAppUserById(user.id);
    res.json({ user: refreshed });
  } catch (error) {
    console.error('Failed to update profile:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});
