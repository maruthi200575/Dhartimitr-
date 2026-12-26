import { Router } from 'express';
import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  notifications,
  providerProfiles,
  serviceCategories,
  serviceEnquiries,
  serviceListings,
  serviceReviews,
} from '../../db/schema.ts';
import { requireAuth, requireRole, type AuthRequest } from '../../middleware/auth.ts';
import { isSafeImageUrl, normalizeImageUrl } from '../security.ts';

export const providerRouter = Router();

// All provider routes require authenticated Service Provider or verified Admin
providerRouter.use(requireAuth, requireRole(['provider', 'admin']));

const safeServiceImageSchema = z
  .string()
  .nullish()
  .transform((v) => normalizeImageUrl(v))
  .refine(
    isSafeImageUrl,
    'Please enter a valid http(s) image URL, relative /path, or upload a JPEG/PNG/WebP image under 2 MB.',
  );

const businessProfileSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required.').max(140),
  logoUrl: safeServiceImageSchema,
  description: z.string().nullish().transform((v) => (v ?? '').trim()).pipe(z.string().max(1000)),
  address: z.string().trim().min(2, 'Address is required.').max(240),
  district: z.string().trim().min(2, 'District is required.').max(80),
  phone: z.string().nullish().transform((v) => (v ?? '').trim()).pipe(z.string().max(24)),
  email: z.string().nullish().transform((v) => (v ?? '').trim()).pipe(z.string().max(120)),
  latitude: z.number().min(-90).max(90).default(12.9716),
  longitude: z.number().min(-180).max(180).default(77.5946),
  workingHours: z.string().nullish().transform((v) => (v ?? '').trim() || '8:00 AM - 7:00 PM').pipe(z.string().max(120)),
});

const listingSchema = z.object({
  categoryId: z.number().int().positive('Please select a valid service category.'),
  serviceName: z.string().trim().min(2, 'Service name must be at least 2 characters.').max(160),
  description: z.string().trim().min(5, 'Description must be at least 5 characters.').max(1200),
  address: z.string().trim().min(2, 'Address is required.').max(240),
  district: z.string().trim().min(2, 'District is required.').max(80),
  contactNumber: z.string().trim().min(6, 'Please enter a valid contact number (at least 6 characters).').max(24),
  latitude: z.number().min(-90).max(90).default(12.9716),
  longitude: z.number().min(-180).max(180).default(77.5946),
  availableProducts: z.string().nullish().transform((v) => (v ?? '').trim()).pipe(z.string().max(600)),
  pricingInfo: z.string().nullish().transform((v) => (v ?? '').trim()).pipe(z.string().max(240)),
  workingHours: z.string().nullish().transform((v) => (v ?? '').trim() || '8:00 AM - 7:00 PM').pipe(z.string().max(120)),
  imageUrl: safeServiceImageSchema,
  isAvailable: z.boolean().default(true),
});

const enquiryResponseSchema = z.object({
  providerResponse: z.string().trim().min(1).max(1000),
  status: z.enum(['answered', 'accepted', 'rejected']),
});

async function getOrCreateProviderProfile(userId: number, fallbackName: string, fallbackEmail: string) {
  const existing = await db
    .select()
    .from(providerProfiles)
    .where(eq(providerProfiles.userId, userId))
    .limit(1);
  if (existing.length > 0) return existing[0];

  const [created] = await db
    .insert(providerProfiles)
    .values({
      userId,
      businessName: `${fallbackName || 'Partner'} Agri Services`,
      email: fallbackEmail,
      verificationStatus: 'pending',
    })
    .onConflictDoNothing({ target: providerProfiles.userId })
    .returning();
  if (created) return created;

  const [refetched] = await db
    .select()
    .from(providerProfiles)
    .where(eq(providerProfiles.userId, userId))
    .limit(1);
  if (!refetched) {
    throw new Error('Failed to load or initialize provider profile.');
  }
  return refetched;
}

// Overview KPIs + business profile
providerRouter.get('/overview', async (req: AuthRequest, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );

    const [listings, enquiries] = await Promise.all([
      db
        .select()
        .from(serviceListings)
        .where(eq(serviceListings.providerId, provider.id)),
      db
        .select()
        .from(serviceEnquiries)
        .where(eq(serviceEnquiries.providerId, provider.id)),
    ]);

    const listingIds = listings.map((l) => l.id);
    const listingNameMap = new Map(listings.map((l) => [l.id, l.serviceName]));
    const reviews =
      listingIds.length > 0
        ? (
            await db
              .select({
                id: serviceReviews.id,
                listingId: serviceReviews.listingId,
                farmerName: serviceReviews.farmerName,
                rating: serviceReviews.rating,
                comment: serviceReviews.comment,
                createdAt: serviceReviews.createdAt,
              })
              .from(serviceReviews)
              .where(inArray(serviceReviews.listingId, listingIds))
              .orderBy(desc(serviceReviews.createdAt))
          ).map((r) => ({
            ...r,
            serviceName: listingNameMap.get(r.listingId) ?? 'Service Listing',
          }))
        : [];

    res.json({
      profile: provider,
      stats: {
        totalListings: listings.length,
        activeListings: listings.filter(
          (l) => l.approvalStatus === 'approved' && l.isAvailable,
        ).length,
        pendingListings: listings.filter((l) => l.approvalStatus === 'pending').length,
        totalEnquiries: enquiries.length,
        unansweredEnquiries: enquiries.filter((e) => e.status === 'open').length,
        profileViews: provider.profileViews,
        avgRating:
          reviews.length > 0
            ? Math.round(
                (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) * 10,
              ) / 10
            : 0,
      },
      reviews,
    });
  } catch (error) {
    console.error('Provider overview error:', error);
    res.status(500).json({ error: 'Failed to load business overview.' });
  }
});

// Update business profile (cannot self-verify)
providerRouter.put('/profile', async (req: AuthRequest, res) => {
  try {
    const parsed = businessProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please enter valid business profile details.',
      });
      return;
    }
    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );
    const [updated] = await db
      .update(providerProfiles)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(providerProfiles.id, provider.id))
      .returning();
    res.json({ profile: updated });
  } catch (error) {
    console.error('Update provider profile error:', error);
    res.status(500).json({ error: 'Failed to update business profile.' });
  }
});

// Service listings CRUD
providerRouter.get('/listings', async (req: AuthRequest, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );
    const rows = await db
      .select({
        id: serviceListings.id,
        categoryId: serviceListings.categoryId,
        categoryName: serviceCategories.nameEn,
        categorySlug: serviceCategories.slug,
        serviceName: serviceListings.serviceName,
        description: serviceListings.description,
        address: serviceListings.address,
        district: serviceListings.district,
        contactNumber: serviceListings.contactNumber,
        latitude: serviceListings.latitude,
        longitude: serviceListings.longitude,
        availableProducts: serviceListings.availableProducts,
        pricingInfo: serviceListings.pricingInfo,
        workingHours: serviceListings.workingHours,
        imageUrl: serviceListings.imageUrl,
        isAvailable: serviceListings.isAvailable,
        approvalStatus: serviceListings.approvalStatus,
        createdAt: serviceListings.createdAt,
        updatedAt: serviceListings.updatedAt,
      })
      .from(serviceListings)
      .innerJoin(serviceCategories, eq(serviceListings.categoryId, serviceCategories.id))
      .where(eq(serviceListings.providerId, provider.id))
      .orderBy(desc(serviceListings.createdAt));

    res.json({ listings: rows });
  } catch (error) {
    console.error('Load provider listings error:', error);
    res.status(500).json({ error: 'Failed to load service listings.' });
  }
});

providerRouter.post('/listings', async (req: AuthRequest, res) => {
  try {
    const parsed = listingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please complete all required service fields.',
      });
      return;
    }

    const catExists = await db
      .select({ id: serviceCategories.id })
      .from(serviceCategories)
      .where(eq(serviceCategories.id, parsed.data.categoryId))
      .limit(1);
    if (catExists.length === 0) {
      res.status(400).json({ error: 'Selected service category does not exist.' });
      return;
    }

    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );

    // Every newly submitted service requires Admin approval before publishing
    // to the Farmer Nearby Services directory.
    const [created] = await db
      .insert(serviceListings)
      .values({
        ...parsed.data,
        providerId: provider.id,
        approvalStatus: 'pending',
      })
      .returning();

    // Notify Admin non-blockingly so pending approvals are easy to spot
    try {
      await db.insert(notifications).values({
        targetRole: 'admin',
        title: 'New Service Awaiting Approval',
        message: `"${created.serviceName}" (${created.district}) was submitted by ${provider.businessName} and needs approval before appearing in Nearby Services.`,
        type: 'info',
      });
    } catch (notifErr) {
      console.error('Admin approval notification failed:', notifErr);
    }

    res.status(201).json({ listing: created });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({ error: 'Failed to create service listing.' });
  }
});

providerRouter.put('/listings/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = listingSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service listing ID.' });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid service update details.',
      });
      return;
    }
    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );
    const existing = await db
      .select({ id: serviceListings.id, approvalStatus: serviceListings.approvalStatus })
      .from(serviceListings)
      .where(and(eq(serviceListings.id, id), eq(serviceListings.providerId, provider.id)))
      .limit(1);
    if (existing.length === 0) {
      res.status(404).json({ error: 'Service listing not found.' });
      return;
    }

    // Preserve Admin moderation state — editing never bypasses Admin approval.
    const nextApprovalStatus = existing[0].approvalStatus;

    const [updated] = await db
      .update(serviceListings)
      .set({
        ...parsed.data,
        approvalStatus: nextApprovalStatus,
        updatedAt: new Date(),
      })
      .where(and(eq(serviceListings.id, id), eq(serviceListings.providerId, provider.id)))
      .returning();
    res.json({ listing: updated });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({ error: 'Failed to update listing.' });
  }
});

providerRouter.delete('/listings/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid listing ID.' });
      return;
    }
    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );
    await db
      .delete(serviceListings)
      .where(and(eq(serviceListings.id, id), eq(serviceListings.providerId, provider.id)));
    res.json({ success: true });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({ error: 'Failed to delete listing.' });
  }
});

// Enquiries strictly for this provider's listings
providerRouter.get('/enquiries', async (req: AuthRequest, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );
    const rows = await db
      .select({
        id: serviceEnquiries.id,
        listingId: serviceEnquiries.listingId,
        serviceName: serviceListings.serviceName,
        farmerName: serviceEnquiries.farmerName,
        farmerPhone: serviceEnquiries.farmerPhone,
        message: serviceEnquiries.message,
        providerResponse: serviceEnquiries.providerResponse,
        status: serviceEnquiries.status,
        createdAt: serviceEnquiries.createdAt,
        updatedAt: serviceEnquiries.updatedAt,
      })
      .from(serviceEnquiries)
      .innerJoin(serviceListings, eq(serviceEnquiries.listingId, serviceListings.id))
      .where(eq(serviceEnquiries.providerId, provider.id))
      .orderBy(desc(serviceEnquiries.createdAt));
    res.json({ enquiries: rows });
  } catch (error) {
    console.error('Load provider enquiries error:', error);
    res.status(500).json({ error: 'Failed to load enquiries.' });
  }
});

providerRouter.patch('/enquiries/:id/respond', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = enquiryResponseSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Please enter a valid response and status.' });
      return;
    }
    const provider = await getOrCreateProviderProfile(
      req.appUser!.id,
      req.appUser!.fullName,
      req.appUser!.email,
    );
    const [updated] = await db
      .update(serviceEnquiries)
      .set({
        providerResponse: parsed.data.providerResponse,
        status: parsed.data.status,
        updatedAt: new Date(),
      })
      .where(and(eq(serviceEnquiries.id, id), eq(serviceEnquiries.providerId, provider.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    res.json({ enquiry: updated });
  } catch (error) {
    console.error('Respond enquiry error:', error);
    res.status(500).json({ error: 'Failed to respond to enquiry.' });
  }
});

providerRouter.get('/notifications', async (req: AuthRequest, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const rows = await db
      .select()
      .from(notifications)
      .where(
        or(
          eq(notifications.userId, req.appUser!.id),
          and(
            isNull(notifications.userId),
            or(eq(notifications.targetRole, 'all'), eq(notifications.targetRole, 'provider')),
          ),
        ),
      )
      .orderBy(desc(notifications.createdAt))
      .limit(20);
    res.json({ notifications: rows });
  } catch (error) {
    console.error('Load provider notifications error:', error);
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});
