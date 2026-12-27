import { Router } from 'express';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  adminActivityLogs,
  agriculturalArticles,
  cropDiseases,
  cropScans,
  farmerStories,
  farms,
  governmentSchemes,
  marketPrices,
  notifications,
  platformSettings,
  profiles,
  profitCalculations,
  providerProfiles,
  serviceCategories,
  serviceEnquiries,
  serviceListings,
  supportedCrops,
  userRoles,
} from '../../db/schema.ts';
import { requireAuth, requireRole, type AuthRequest } from '../../middleware/auth.ts';
import { DARTIMITR_AI_MODEL } from '../../lib/gemini.ts';
import { getPublicPageSettings, savePublicPageSettings } from '../publicSettings.ts';
import {
  createFaqId,
  deleteAiQuickFaq,
  deleteDiseaseReference,
  getAiQuickFaqs,
  getDiseaseReferences,
  saveAiQuickFaqs,
  saveDiseaseReference,
} from '../aiKnowledge.ts';
import { isSafeImageUrl, isSafeUrl, normalizeImageUrl } from '../security.ts';
import { syncLiveMarketPrices } from '../agmarknet.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole(['admin']));

async function logAdminAction(
  req: AuthRequest,
  action: string,
  targetType: string,
  targetId: string | number,
  details: string,
) {
  try {
    await db.insert(adminActivityLogs).values({
      adminUserId: req.appUser!.id,
      adminEmail: req.appUser!.email,
      action,
      targetType,
      targetId: String(targetId),
      details,
    });
  } catch (error) {
    console.error('Admin audit log write failed:', error);
  }
}

// --- Real Database Analytics Overview ---
adminRouter.get('/analytics', async (_req, res) => {
  try {
    const [
      allUsers,
      allScans,
      allSchemes,
      allListings,
      allEnquiries,
      allProviders,
      allCrops,
      allDiseases,
    ] = await Promise.all([
      db
        .select({
          id: profiles.id,
          role: userRoles.role,
          status: profiles.status,
          createdAt: profiles.createdAt,
        })
        .from(profiles)
        .leftJoin(userRoles, eq(userRoles.userId, profiles.id)),
      db
        .select({
          id: cropScans.id,
          detectedCropName: cropScans.detectedCropName,
          diseaseName: cropScans.diseaseName,
          status: cropScans.status,
          isLowConfidence: cropScans.isLowConfidence,
          isHealthy: cropScans.isHealthy,
          createdAt: cropScans.createdAt,
        })
        .from(cropScans),
      db.select({ id: governmentSchemes.id, isPublished: governmentSchemes.isPublished }).from(governmentSchemes),
      db
        .select({
          id: serviceListings.id,
          approvalStatus: serviceListings.approvalStatus,
          isAvailable: serviceListings.isAvailable,
          createdAt: serviceListings.createdAt,
        })
        .from(serviceListings),
      db.select({ id: serviceEnquiries.id }).from(serviceEnquiries),
      db
        .select({
          id: providerProfiles.id,
          verificationStatus: providerProfiles.verificationStatus,
        })
        .from(providerProfiles),
      db.select({ id: supportedCrops.id, nameEn: supportedCrops.nameEn, isActive: supportedCrops.isActive }).from(supportedCrops),
      db.select({ id: cropDiseases.id, isActive: cropDiseases.isActive }).from(cropDiseases),
    ]);

    const farmersCount = allUsers.filter((u) => (u.role ?? 'farmer') === 'farmer').length;
    const providersCount = allUsers.filter((u) => u.role === 'provider').length;
    const completedDiagnoses = allScans.filter((s) => s.status === 'completed').length;
    const activeListings = allListings.filter(
      (l) => l.approvalStatus === 'approved' && l.isAvailable,
    ).length;

    // Group real registrations by YYYY-MM
    const monthlyMap = new Map<string, { month: string; farmers: number; providers: number; total: number }>();
    for (const u of allUsers) {
      const month = u.createdAt.toISOString().slice(0, 7);
      const entry = monthlyMap.get(month) ?? { month, farmers: 0, providers: 0, total: 0 };
      if (u.role === 'provider') entry.providers += 1;
      else if ((u.role ?? 'farmer') === 'farmer') entry.farmers += 1;
      entry.total += 1;
      monthlyMap.set(month, entry);
    }

    // Group daily scans
    const dailyScanMap = new Map<string, number>();
    const cropCountMap = new Map<string, number>();
    const diseaseCountMap = new Map<string, number>();

    for (const s of allScans) {
      const day = s.createdAt.toISOString().slice(0, 10);
      dailyScanMap.set(day, (dailyScanMap.get(day) ?? 0) + 1);
      if (s.detectedCropName) {
        cropCountMap.set(s.detectedCropName, (cropCountMap.get(s.detectedCropName) ?? 0) + 1);
      }
      if (s.diseaseName && !s.isHealthy && s.status === 'completed') {
        diseaseCountMap.set(s.diseaseName, (diseaseCountMap.get(s.diseaseName) ?? 0) + 1);
      }
    }

    const recentMarketUpdates = await db
      .select({
        date: marketPrices.priceDate,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(marketPrices)
      .groupBy(marketPrices.priceDate)
      .orderBy(asc(marketPrices.priceDate));

    res.json({
      kpis: {
        totalUsers: allUsers.length,
        totalFarmers: farmersCount,
        totalProviders: providersCount,
        totalCropScans: allScans.length,
        totalDiagnoses: completedDiagnoses,
        totalSchemes: allSchemes.filter((s) => s.isPublished).length,
        activeListings,
        pendingListings: allListings.filter((l) => l.approvalStatus === 'pending').length,
        pendingProviders: allProviders.filter((p) => p.verificationStatus === 'pending').length,
        totalPlatformActivity: allScans.length + allEnquiries.length + allListings.length,
      },
      charts: {
        monthlyRegistrations: Array.from(monthlyMap.values()).sort((a, b) =>
          a.month.localeCompare(b.month),
        ),
        dailyScans: Array.from(dailyScanMap.entries())
          .map(([date, scans]) => ({ date, scans }))
          .sort((a, b) => a.date.localeCompare(b.date)),
        mostScannedCrops: Array.from(cropCountMap.entries())
          .map(([crop, count]) => ({ crop, count }))
          .sort((a, b) => b.count - a.count),
        commonDiseases: Array.from(diseaseCountMap.entries())
          .map(([disease, count]) => ({ disease, count }))
          .sort((a, b) => b.count - a.count),
        marketPriceActivity: recentMarketUpdates,
      },
      aiModel: {
        modelVersion: DARTIMITR_AI_MODEL,
        deploymentStatus: process.env.GEMINI_API_KEY ? 'Configured (Server-side)' : 'Missing API Key',
        supportedCropClasses: allCrops.filter((c) => c.isActive).length,
        supportedDiseaseClasses: allDiseases.filter((d) => d.isActive).length,
        totalPredictions: allScans.length,
        completedPredictions: completedDiagnoses,
        lowConfidencePredictions: allScans.filter((s) => s.status === 'low_confidence').length,
        failedPredictions: allScans.filter((s) => s.status === 'failed').length,
      },
    });
  } catch (error) {
    console.error('Admin analytics error:', error);
    res.status(500).json({ error: 'Failed to load platform analytics.' });
  }
});

// --- User Management ---
adminRouter.get('/users', async (req, res) => {
  try {
    const roleFilter = typeof req.query.role === 'string' ? req.query.role : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    const rows = await db
      .select({
        id: profiles.id,
        email: profiles.email,
        fullName: profiles.fullName,
        phone: profiles.phone,
        district: profiles.district,
        status: profiles.status,
        role: userRoles.role,
        onboardingCompleted: profiles.onboardingCompleted,
        createdAt: profiles.createdAt,
      })
      .from(profiles)
      .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
      .orderBy(desc(profiles.createdAt));

    const filtered = rows.filter((u) => {
      const r = u.role ?? 'farmer';
      if (roleFilter !== 'all' && r !== roleFilter) return false;
      if (
        search &&
        !u.fullName.toLowerCase().includes(search) &&
        !u.email.toLowerCase().includes(search) &&
        !(u.district ?? '').toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    });

    res.json({ users: filtered });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

adminRouter.patch('/users/:id/status', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status === 'suspended' ? 'suspended' : 'active';
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    if (id === req.appUser!.id && status === 'suspended') {
      res.status(400).json({ error: 'You cannot suspend your own admin account.' });
      return;
    }
    const [updated] = await db
      .update(profiles)
      .set({ status, updatedAt: new Date() })
      .where(eq(profiles.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await logAdminAction(req, `user_${status}`, 'user', id, `Updated status to ${status} for ${updated.email}`);
    res.json({ user: updated });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ error: 'Failed to update user status.' });
  }
});

// --- Service Providers & Listings Moderation ---
adminRouter.get('/providers', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: providerProfiles.id,
        userId: providerProfiles.userId,
        businessName: providerProfiles.businessName,
        district: providerProfiles.district,
        phone: providerProfiles.phone,
        email: providerProfiles.email,
        address: providerProfiles.address,
        verificationStatus: providerProfiles.verificationStatus,
        profileViews: providerProfiles.profileViews,
        createdAt: providerProfiles.createdAt,
      })
      .from(providerProfiles)
      .orderBy(desc(providerProfiles.createdAt));
    res.json({ providers: rows });
  } catch (error) {
    console.error('Load providers error:', error);
    res.status(500).json({ error: 'Failed to load service providers.' });
  }
});

adminRouter.patch('/providers/:id/verify', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.enum(['pending', 'verified', 'rejected']).safeParse(req.body?.status);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }
    const [updated] = await db
      .update(providerProfiles)
      .set({ verificationStatus: parsed.data, updatedAt: new Date() })
      .where(eq(providerProfiles.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Provider not found.' });
      return;
    }
    await logAdminAction(
      req,
      `provider_${parsed.data}`,
      'provider',
      id,
      `Set verification status to ${parsed.data} for ${updated.businessName}`,
    );
    res.json({ provider: updated });
  } catch (error) {
    console.error('Verify provider error:', error);
    res.status(500).json({ error: 'Failed to update provider verification.' });
  }
});

adminRouter.get('/listings', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const rows = await db
      .select({
        id: serviceListings.id,
        serviceName: serviceListings.serviceName,
        businessName: providerProfiles.businessName,
        categoryName: serviceCategories.nameEn,
        district: serviceListings.district,
        contactNumber: serviceListings.contactNumber,
        pricingInfo: serviceListings.pricingInfo,
        isAvailable: serviceListings.isAvailable,
        approvalStatus: serviceListings.approvalStatus,
        createdAt: serviceListings.createdAt,
      })
      .from(serviceListings)
      .innerJoin(providerProfiles, eq(serviceListings.providerId, providerProfiles.id))
      .innerJoin(serviceCategories, eq(serviceListings.categoryId, serviceCategories.id))
      .orderBy(desc(serviceListings.createdAt));
    res.json({ listings: rows });
  } catch (error) {
    console.error('Load admin listings error:', error);
    res.status(500).json({ error: 'Failed to load listings.' });
  }
});

adminRouter.patch('/listings/:id/moderate', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z.enum(['pending', 'approved', 'rejected']).safeParse(req.body?.status);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid approval status.' });
      return;
    }
    const [updated] = await db
      .update(serviceListings)
      .set({ approvalStatus: parsed.data, updatedAt: new Date() })
      .where(eq(serviceListings.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    await logAdminAction(
      req,
      `listing_${parsed.data}`,
      'listing',
      id,
      `Moderated "${updated.serviceName}" -> ${parsed.data}`,
    );
    res.json({ listing: updated });
  } catch (error) {
    console.error('Moderate listing error:', error);
    res.status(500).json({ error: 'Failed to moderate listing.' });
  }
});

adminRouter.put('/listings/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      serviceName: z.string().trim().min(2).max(160),
      district: z.string().trim().min(2).max(80),
      contactNumber: z.string().trim().max(30).default(''),
      pricingInfo: z.string().trim().max(160).default(''),
      imageUrl: z
        .string()
        .nullish()
        .transform((v) => normalizeImageUrl(v))
        .refine(isSafeImageUrl, 'Invalid image URL'),
      isAvailable: z.boolean().default(true),
      approvalStatus: z.enum(['pending', 'approved', 'rejected']).default('approved'),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid service listing details.' });
      return;
    }
    const [updated] = await db
      .update(serviceListings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(serviceListings.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    await logAdminAction(req, 'listing_updated', 'listing', id, `Updated "${updated.serviceName}"`);
    res.json({ listing: updated });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({ error: 'Failed to update listing.' });
  }
});

adminRouter.delete('/listings/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(serviceListings).where(eq(serviceListings.id, id));
    await logAdminAction(req, 'listing_deleted', 'listing', id, 'Deleted listing');
    res.json({ success: true });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({ error: 'Failed to delete listing.' });
  }
});

// --- Crops & Disease Management ---
adminRouter.get('/crops-diseases', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const [crops, diseases] = await Promise.all([
      db.select().from(supportedCrops).orderBy(asc(supportedCrops.id)),
      db.select().from(cropDiseases).orderBy(asc(cropDiseases.cropId), asc(cropDiseases.name)),
    ]);
    res.json({ crops, diseases });
  } catch (error) {
    console.error('Load crops/diseases error:', error);
    res.status(500).json({ error: 'Failed to load crops and diseases.' });
  }
});

const safeCropImageSchema = z
  .string()
  .nullish()
  .transform((v) => normalizeImageUrl(v))
  .refine(
    isSafeImageUrl,
    'Please provide a valid https:// image URL, relative /path, or upload a JPEG/PNG/WebP image under 2 MB.',
  );

function normalizeCropSlug(raw: string, fallbackName: string): string {
  const source = (raw || fallbackName || '').toLowerCase().trim();
  return source
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

adminRouter.post('/crops', async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      slug: z.string().nullish().transform((v) => (v ?? '').trim()),
      nameEn: z.string().trim().min(2, 'English crop name is required (at least 2 characters).').max(100),
      nameKn: z.string().nullish().transform((v) => (v ?? '').trim()),
      nameHi: z.string().nullish().transform((v) => (v ?? '').trim()),
      scientificName: z.string().nullish().transform((v) => (v ?? '').trim()),
      description: z.string().nullish().transform((v) => (v ?? '').trim()),
      idealSeason: z.string().nullish().transform((v) => (v ?? '').trim()),
      soilType: z.string().nullish().transform((v) => (v ?? '').trim()),
      waterRequirement: z.string().nullish().transform((v) => (v ?? '').trim()),
      temperatureRange: z.string().nullish().transform((v) => (v ?? '').trim()),
      harvestDays: z.string().nullish().transform((v) => (v ?? '').trim()),
      growingGuide: z.string().nullish().transform((v) => (v ?? '').trim()),
      imageUrl: safeCropImageSchema,
      isActive: z.boolean().optional().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid crop details.' });
      return;
    }

    const d = parsed.data;
    const slug = normalizeCropSlug(d.slug, d.nameEn);
    if (!slug || slug.length < 2) {
      res.status(400).json({ error: 'Please provide a valid crop slug (letters, numbers, hyphens).' });
      return;
    }

    const existing = await db
      .select({ id: supportedCrops.id })
      .from(supportedCrops)
      .where(eq(supportedCrops.slug, slug))
      .limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: `A crop with slug "${slug}" already exists. Choose a different name or slug.` });
      return;
    }

    const [created] = await db
      .insert(supportedCrops)
      .values({
        slug,
        nameEn: d.nameEn,
        nameKn: d.nameKn || d.nameEn,
        nameHi: d.nameHi || d.nameEn,
        scientificName: d.scientificName || '',
        description: d.description || `${d.nameEn} cultivation guide and market reference.`,
        idealSeason: d.idealSeason || 'Kharif / Rabi',
        soilType: d.soilType || 'Well-drained loamy soil',
        waterRequirement: d.waterRequirement || 'Moderate irrigation',
        temperatureRange: d.temperatureRange || '20–32°C',
        harvestDays: d.harvestDays || '90–120 days',
        growingGuide: d.growingGuide || `Prepare soil well, sow certified ${d.nameEn} seeds, and monitor moisture and pests regularly.`,
        imageUrl: d.imageUrl || '',
        isActive: d.isActive,
      })
      .returning();

    await logAdminAction(req, 'crop_created', 'crop', created.id, `Added crop ${created.nameEn} (${created.slug})`);
    res.status(201).json({ crop: created });
  } catch (error) {
    console.error('Create crop error:', error);
    res.status(500).json({ error: 'Failed to add crop. Please try again.' });
  }
});

adminRouter.put('/crops/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid crop ID.' });
      return;
    }
    const schema = z.object({
      nameEn: z.string().trim().min(2, 'English crop name is required.').max(100),
      nameKn: z.string().nullish().transform((v) => (v ?? '').trim()),
      nameHi: z.string().nullish().transform((v) => (v ?? '').trim()),
      scientificName: z.string().nullish().transform((v) => (v ?? '').trim()),
      description: z.string().nullish().transform((v) => (v ?? '').trim()),
      idealSeason: z.string().nullish().transform((v) => (v ?? '').trim()),
      soilType: z.string().nullish().transform((v) => (v ?? '').trim()),
      waterRequirement: z.string().nullish().transform((v) => (v ?? '').trim()),
      temperatureRange: z.string().nullish().transform((v) => (v ?? '').trim()),
      harvestDays: z.string().nullish().transform((v) => (v ?? '').trim()),
      growingGuide: z.string().nullish().transform((v) => (v ?? '').trim()),
      imageUrl: safeCropImageSchema,
      isActive: z.boolean().optional().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid crop update data or image URL.' });
      return;
    }
    const d = parsed.data;
    const [updated] = await db
      .update(supportedCrops)
      .set({
        nameEn: d.nameEn,
        nameKn: d.nameKn || d.nameEn,
        nameHi: d.nameHi || d.nameEn,
        scientificName: d.scientificName ?? '',
        description: d.description || `${d.nameEn} cultivation guide and market reference.`,
        idealSeason: d.idealSeason || 'Kharif / Rabi',
        soilType: d.soilType || 'Well-drained loamy soil',
        waterRequirement: d.waterRequirement || 'Moderate irrigation',
        temperatureRange: d.temperatureRange || '20–32°C',
        harvestDays: d.harvestDays || '90–120 days',
        growingGuide: d.growingGuide || `Monitor ${d.nameEn} crop health and irrigation regularly.`,
        imageUrl: d.imageUrl || '',
        isActive: d.isActive,
      })
      .where(eq(supportedCrops.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Crop not found.' });
      return;
    }
    await logAdminAction(req, 'crop_updated', 'crop', id, `Updated crop ${updated.nameEn}`);
    res.json({ crop: updated });
  } catch (error) {
    console.error('Update crop error:', error);
    res.status(500).json({ error: 'Failed to update crop.' });
  }
});

adminRouter.delete('/crops/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid crop ID.' });
      return;
    }

    const existingRows = await db
      .select({ id: supportedCrops.id, nameEn: supportedCrops.nameEn, slug: supportedCrops.slug })
      .from(supportedCrops)
      .where(eq(supportedCrops.id, id))
      .limit(1);

    if (existingRows.length === 0) {
      res.status(404).json({ error: 'Crop not found.' });
      return;
    }
    const existing = existingRows[0];

    const [farmRefRows, calcRefRows] = await Promise.all([
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(farms)
        .where(eq(farms.cropId, id)),
      db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(profitCalculations)
        .where(eq(profitCalculations.cropId, id)),
    ]);

    const farmCount = farmRefRows[0]?.count ?? 0;
    const calcCount = calcRefRows[0]?.count ?? 0;

    if (farmCount > 0 || calcCount > 0) {
      res.status(409).json({
        error: `Cannot delete "${existing.nameEn}" because it is linked to ${farmCount} farm(s) and ${calcCount} profit calculation(s). Use Edit to hide it instead.`,
      });
      return;
    }

    const [deleted] = await db
      .delete(supportedCrops)
      .where(eq(supportedCrops.id, id))
      .returning({ id: supportedCrops.id, nameEn: supportedCrops.nameEn });

    if (!deleted) {
      res.status(404).json({ error: 'Crop not found.' });
      return;
    }

    await logAdminAction(
      req,
      'crop_deleted',
      'crop',
      id,
      `Deleted crop ${deleted.nameEn} (${existing.slug})`,
    );
    res.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Delete crop error:', error);
    res.status(500).json({ error: 'Failed to delete crop.' });
  }
});

adminRouter.post('/diseases', async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      cropId: z.number().int().positive(),
      slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
      name: z.string().trim().min(2).max(160),
      isHealthy: z.boolean().default(false),
      severity: z.enum(['none', 'low', 'moderate', 'high']).default('moderate'),
      symptoms: z.string().trim().min(5),
      causes: z.string().trim().min(3).default('Environmental / fungal pressure'),
      organicTreatment: z.string().trim().min(5),
      chemicalTreatment: z.string().trim().min(5),
      prevention: z.string().trim().min(5),
      farmingAdvice: z.string().trim().min(5).default('Monitor field regularly.'),
      isActive: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all disease fields.' });
      return;
    }
    const [created] = await db.insert(cropDiseases).values(parsed.data).returning();
    await logAdminAction(req, 'disease_created', 'disease', created.id, `Added disease ${created.name}`);
    res.status(201).json({ disease: created });
  } catch (error) {
    console.error('Create disease error:', error);
    res.status(500).json({ error: 'Failed to add disease. Slug may already exist.' });
  }
});

adminRouter.put('/diseases/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      name: z.string().trim().min(2),
      severity: z.enum(['none', 'low', 'moderate', 'high']),
      symptoms: z.string().trim().min(5),
      organicTreatment: z.string().trim().min(5),
      chemicalTreatment: z.string().trim().min(5),
      prevention: z.string().trim().min(5),
      isActive: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Invalid disease update fields.' });
      return;
    }
    const [updated] = await db
      .update(cropDiseases)
      .set(parsed.data)
      .where(eq(cropDiseases.id, id))
      .returning();
    await logAdminAction(req, 'disease_updated', 'disease', id, `Updated disease ${updated?.name}`);
    res.json({ disease: updated });
  } catch (error) {
    console.error('Update disease error:', error);
    res.status(500).json({ error: 'Failed to update disease.' });
  }
});

adminRouter.delete('/diseases/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(cropDiseases).where(eq(cropDiseases.id, id));
    await logAdminAction(req, 'disease_deleted', 'disease', id, 'Deleted disease entry');
    res.json({ success: true });
  } catch (error) {
    console.error('Delete disease error:', error);
    res.status(500).json({ error: 'Failed to delete disease.' });
  }
});

// --- AI Scan Audit Records ---
adminRouter.get('/ai-scans', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: cropScans.id,
        requestedCropSlug: cropScans.requestedCropSlug,
        detectedCropName: cropScans.detectedCropName,
        diseaseName: cropScans.diseaseName,
        confidence: cropScans.confidence,
        severity: cropScans.severity,
        modelVersion: cropScans.modelVersion,
        status: cropScans.status,
        isLowConfidence: cropScans.isLowConfidence,
        createdAt: cropScans.createdAt,
      })
      .from(cropScans)
      .orderBy(desc(cropScans.createdAt))
      .limit(100);
    res.json({ scans: rows });
  } catch (error) {
    console.error('Load AI scans error:', error);
    res.status(500).json({ error: 'Failed to load AI scan audit records.' });
  }
});

// --- Government Schemes CRUD ---
adminRouter.get('/schemes', async (_req, res) => {
  try {
    const schemes = await db
      .select()
      .from(governmentSchemes)
      .orderBy(desc(governmentSchemes.createdAt));
    res.json({ schemes });
  } catch (error) {
    console.error('Load admin schemes error:', error);
    res.status(500).json({ error: 'Failed to load schemes.' });
  }
});

const schemeSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(3).max(180),
  scope: z.enum(['central', 'karnataka']),
  description: z.string().trim().min(10),
  eligibility: z.string().trim().min(5),
  benefits: z.string().trim().min(5),
  requiredDocuments: z.string().trim().min(5),
  applicationProcedure: z.string().trim().min(5),
  officialUrl: z.string().url(),
  lastVerifiedDate: z.string().min(4).max(20),
  isPublished: z.boolean().default(true),
});

adminRouter.post('/schemes', async (req: AuthRequest, res) => {
  try {
    const parsed = schemeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all scheme fields with a valid URL.' });
      return;
    }
    const [created] = await db.insert(governmentSchemes).values(parsed.data).returning();
    await logAdminAction(req, 'scheme_created', 'scheme', created.id, `Created ${created.name}`);
    res.status(201).json({ scheme: created });
  } catch (error) {
    console.error('Create scheme error:', error);
    res.status(500).json({ error: 'Failed to add scheme. Slug may already exist.' });
  }
});

adminRouter.patch('/schemes/:id/publish', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const isPublished = Boolean(req.body?.isPublished);
    const [updated] = await db
      .update(governmentSchemes)
      .set({ isPublished })
      .where(eq(governmentSchemes.id, id))
      .returning();
    await logAdminAction(
      req,
      isPublished ? 'scheme_published' : 'scheme_unpublished',
      'scheme',
      id,
      `${updated?.name}`,
    );
    res.json({ scheme: updated });
  } catch (error) {
    console.error('Publish scheme error:', error);
    res.status(500).json({ error: 'Failed to update scheme visibility.' });
  }
});

adminRouter.put('/schemes/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = schemeSchema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Please enter valid scheme details and URL.' });
      return;
    }
    if (!isSafeUrl(parsed.data.officialUrl)) {
      res.status(400).json({ error: 'Official URL must start with http:// or https://.' });
      return;
    }
    const [updated] = await db
      .update(governmentSchemes)
      .set(parsed.data)
      .where(eq(governmentSchemes.id, id))
      .returning();
    await logAdminAction(req, 'scheme_updated', 'scheme', id, `Updated ${updated?.name}`);
    res.json({ scheme: updated });
  } catch (error) {
    console.error('Update scheme error:', error);
    res.status(500).json({ error: 'Failed to update scheme.' });
  }
});

adminRouter.delete('/schemes/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(governmentSchemes).where(eq(governmentSchemes.id, id));
    await logAdminAction(req, 'scheme_deleted', 'scheme', id, 'Deleted government scheme');
    res.json({ success: true });
  } catch (error) {
    console.error('Delete scheme error:', error);
    res.status(500).json({ error: 'Failed to delete scheme.' });
  }
});

// --- Market Prices Management ---
const priceSchema = z.object({
  cropId: z.number().int().positive(),
  mandiName: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  district: z.string().trim().min(2).max(80),
  state: z.string().trim().default('Karnataka'),
  minPrice: z.number().int().positive(),
  maxPrice: z.number().int().positive(),
  modalPrice: z.number().int().positive(),
  sourceType: z.enum(['sample', 'live', 'delayed', 'admin']).default('admin'),
  priceDate: z.string().min(10).max(10),
});

adminRouter.post('/market-prices', async (req: AuthRequest, res) => {
  try {
    const parsed = priceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter valid market price details.' });
      return;
    }
    const [cropExists] = await db
      .select({ id: supportedCrops.id })
      .from(supportedCrops)
      .where(eq(supportedCrops.id, parsed.data.cropId))
      .limit(1);
    if (!cropExists) {
      res.status(400).json({ error: 'Selected crop does not exist. Please pick a valid crop.' });
      return;
    }
    const [created] = await db.insert(marketPrices).values(parsed.data).returning();
    await logAdminAction(
      req,
      'market_price_added',
      'market_price',
      created.id,
      `Added ${parsed.data.mandiName} modal INR ${parsed.data.modalPrice}`,
    );
    res.status(201).json({ price: created });
  } catch (error) {
    console.error('Add market price error:', error);
    res.status(500).json({ error: 'Failed to save market price.' });
  }
});

adminRouter.put('/market-prices/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = priceSchema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Please enter valid market price details.' });
      return;
    }
    const [cropExists] = await db
      .select({ id: supportedCrops.id })
      .from(supportedCrops)
      .where(eq(supportedCrops.id, parsed.data.cropId))
      .limit(1);
    if (!cropExists) {
      res.status(400).json({ error: 'Selected crop does not exist. Please pick a valid crop.' });
      return;
    }
    const [updated] = await db
      .update(marketPrices)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(marketPrices.id, id))
      .returning();
    await logAdminAction(
      req,
      'market_price_updated',
      'market_price',
      id,
      `Updated ${parsed.data.mandiName} modal INR ${parsed.data.modalPrice}`,
    );
    res.json({ price: updated });
  } catch (error) {
    console.error('Update market price error:', error);
    res.status(500).json({ error: 'Failed to update market price.' });
  }
});

adminRouter.delete('/market-prices/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(marketPrices).where(eq(marketPrices.id, id));
    await logAdminAction(req, 'market_price_deleted', 'market_price', id, 'Deleted price row');
    res.json({ success: true });
  } catch (error) {
    console.error('Delete market price error:', error);
    res.status(500).json({ error: 'Failed to delete market price.' });
  }
});

adminRouter.post('/market-prices/sync-live', async (req: AuthRequest, res) => {
  try {
    const result = await syncLiveMarketPrices({ force: true });
    if (result.status === 'not_configured') {
      res.status(400).json({ error: result.message, status: result.status });
      return;
    }
    if (result.status === 'unavailable') {
      res.status(502).json({ error: result.message, status: result.status });
      return;
    }
    await logAdminAction(
      req,
      'market_prices_live_sync',
      'market_price',
      'agmarknet',
      result.message,
    );
    res.json(result);
  } catch (error) {
    console.error('Admin live market price sync error:', error);
    res.status(500).json({ error: 'Failed to sync live market prices.' });
  }
});

// --- Agricultural Articles ---
adminRouter.post('/articles', async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(5).max(180),
      cropSlug: z.string().trim().default('general'),
      category: z.string().trim().default('Tip'),
      summary: z.string().trim().min(10),
      content: z.string().trim().min(20),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all article fields.' });
      return;
    }
    const [created] = await db.insert(agriculturalArticles).values(parsed.data).returning();
    await logAdminAction(req, 'article_created', 'article', created.id, created.title);
    res.status(201).json({ article: created });
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ error: 'Failed to publish article.' });
  }
});

// --- Broadcast Notifications ---
adminRouter.post('/notifications', async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      targetRole: z.enum(['all', 'farmer', 'provider']),
      title: z.string().trim().min(3).max(120),
      message: z.string().trim().min(5).max(600),
      type: z.enum(['info', 'alert', 'scheme']).default('info'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete notification title and message.' });
      return;
    }
    const [created] = await db.insert(notifications).values(parsed.data).returning();
    await logAdminAction(
      req,
      'notification_sent',
      'notification',
      created.id,
      `Sent to ${parsed.data.targetRole}: ${parsed.data.title}`,
    );
    res.status(201).json({ notification: created });
  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({ error: 'Failed to send notification.' });
  }
});

// --- Logs & Settings ---
adminRouter.get('/logs', async (_req, res) => {
  try {
    const logs = await db
      .select()
      .from(adminActivityLogs)
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(60);
    res.json({ logs });
  } catch (error) {
    console.error('Load logs error:', error);
    res.status(500).json({ error: 'Failed to load activity logs.' });
  }
});

adminRouter.get('/settings', async (_req, res) => {
  try {
    const settings = await db
      .select()
      .from(platformSettings)
      .orderBy(asc(platformSettings.key));
    res.json({ settings });
  } catch (error) {
    console.error('Load settings error:', error);
    res.status(500).json({ error: 'Failed to load platform settings.' });
  }
});

// --- Farmer Success Stories CRUD (Voices from the Field) ---
const storySchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  cropSlug: z.string().trim().max(40).default('general'),
  quote: z.string().trim().min(10).max(500),
  imageUrl: z.string().trim().max(500).default('').refine(isSafeUrl, 'Invalid image URL'),
  isSample: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

adminRouter.get('/stories', async (_req, res) => {
  try {
    const stories = await db
      .select()
      .from(farmerStories)
      .orderBy(desc(farmerStories.updatedAt));
    res.json({ stories });
  } catch (error) {
    console.error('Load stories error:', error);
    res.status(500).json({ error: 'Failed to load farmer stories.' });
  }
});

adminRouter.post('/stories', async (req: AuthRequest, res) => {
  try {
    const parsed = storySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all story fields with a valid image URL.' });
      return;
    }
    const [created] = await db.insert(farmerStories).values(parsed.data).returning();
    await logAdminAction(req, 'story_created', 'story', created.id, `Added story by ${created.authorName}`);
    res.status(201).json({ story: created });
  } catch (error) {
    console.error('Create story error:', error);
    res.status(500).json({ error: 'Failed to add farmer story.' });
  }
});

adminRouter.put('/stories/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = storySchema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: 'Please complete all story fields with a valid image URL.' });
      return;
    }
    const [updated] = await db
      .update(farmerStories)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(farmerStories.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    await logAdminAction(req, 'story_updated', 'story', id, `Updated story by ${updated.authorName}`);
    res.json({ story: updated });
  } catch (error) {
    console.error('Update story error:', error);
    res.status(500).json({ error: 'Failed to update farmer story.' });
  }
});

adminRouter.delete('/stories/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(farmerStories).where(eq(farmerStories.id, id));
    await logAdminAction(req, 'story_deleted', 'story', id, 'Deleted farmer story');
    res.json({ success: true });
  } catch (error) {
    console.error('Delete story error:', error);
    res.status(500).json({ error: 'Failed to delete farmer story.' });
  }
});

// --- Public Page Access & Visibility Controls ---
const publicSettingsSchema = z.object({
  publicAccessEnabled: z.boolean(),
  showCrops: z.boolean(),
  showAiScan: z.boolean(),
  showMarketPrices: z.boolean(),
  showWeather: z.boolean(),
  showServices: z.boolean(),
  showSchemes: z.boolean(),
  allowPublicRegistration: z.boolean(),
  announcement: z.string().max(300).default(''),
  supportPhone: z.string().max(60).optional(),
  supportEmail: z.string().max(120).optional(),
});

adminRouter.get('/public-settings', async (_req, res) => {
  try {
    const settings = await getPublicPageSettings();
    res.json({ settings });
  } catch (error) {
    console.error('Load public settings error:', error);
    res.status(500).json({ error: 'Failed to load public page settings.' });
  }
});

adminRouter.put('/public-settings', async (req: AuthRequest, res) => {
  try {
    const parsed = publicSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid public page settings.' });
      return;
    }
    const saved = await savePublicPageSettings(parsed.data);
    await logAdminAction(
      req,
      'public_settings_updated',
      'platform_settings',
      'public_page',
      `Updated announcement & public contact info`,
    );
    res.json({ settings: saved });
  } catch (error) {
    console.error('Save public settings error:', error);
    res.status(500).json({ error: 'Failed to save public page settings.' });
  }
});

// --- Admin AI Knowledge: Disease Visual Cues, Reference Photos & Instant FAQs ---
const diseaseReferencePhotoSchema = z.object({
  imageUrl: z
    .string()
    .transform((v) => normalizeImageUrl(v))
    .refine(
      (v) => Boolean(v) && isSafeImageUrl(v),
      'Please provide a valid https:// URL, /path, or JPEG/PNG/WebP image under 2 MB.',
    ),
  caption: z.string().trim().max(140).optional().default(''),
});

const diseaseReferenceSchema = z.object({
  cropSlug: z.string().trim().min(2).max(40),
  diseaseName: z.string().trim().min(2).max(160),
  visualCue: z.string().trim().max(320).optional().default(''),
  photos: z.array(diseaseReferencePhotoSchema).max(2).default([]),
});

const faqItemSchema = z.object({
  cropSlug: z.enum(['general', 'rice', 'tomato', 'maize', 'cotton', 'ragi', 'sugarcane']).default('general'),
  language: z.enum(['en', 'kn', 'hi', 'mr', 'te']).default('en'),
  question: z.string().trim().min(3).max(220),
  keywords: z.array(z.string().trim().min(2).max(40)).max(12).default([]),
  answer: z.string().trim().min(5).max(1200),
  followUps: z.array(z.string().trim().min(2).max(70)).max(3).default([]),
  isActive: z.boolean().default(true),
});

adminRouter.get('/ai-knowledge', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const [references, faqs] = await Promise.all([getDiseaseReferences(), getAiQuickFaqs()]);
    res.json({ references, faqs });
  } catch (error) {
    console.error('Load AI knowledge error:', error);
    res.status(500).json({ error: 'Failed to load AI knowledge settings.' });
  }
});

adminRouter.put('/ai-knowledge/reference/:diseaseSlug', async (req: AuthRequest, res) => {
  try {
    const diseaseSlug = String(req.params.diseaseSlug ?? '').trim().toLowerCase();
    if (!/^[a-z0-9-]{2,100}$/.test(diseaseSlug)) {
      res.status(400).json({ error: 'Invalid disease identifier.' });
      return;
    }
    const parsed = diseaseReferenceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check photo URLs and visual cue details.',
      });
      return;
    }
    const references = await saveDiseaseReference({
      diseaseSlug,
      cropSlug: parsed.data.cropSlug,
      diseaseName: parsed.data.diseaseName,
      visualCue: parsed.data.visualCue,
      photos: parsed.data.photos,
    });
    await logAdminAction(
      req,
      'ai_reference_updated',
      'disease_reference',
      diseaseSlug,
      `Saved ${parsed.data.photos.length} photo(s) & visual cue for ${parsed.data.diseaseName}`,
    );
    res.json({ references, reference: references[diseaseSlug] });
  } catch (error) {
    console.error('Save disease reference error:', error);
    res.status(500).json({ error: 'Failed to save disease reference.' });
  }
});

adminRouter.delete('/ai-knowledge/reference/:diseaseSlug', async (req: AuthRequest, res) => {
  try {
    const diseaseSlug = String(req.params.diseaseSlug ?? '').trim().toLowerCase();
    const references = await deleteDiseaseReference(diseaseSlug);
    await logAdminAction(
      req,
      'ai_reference_deleted',
      'disease_reference',
      diseaseSlug,
      `Cleared reference photos & cue for ${diseaseSlug}`,
    );
    res.json({ references });
  } catch (error) {
    console.error('Delete disease reference error:', error);
    res.status(500).json({ error: 'Failed to remove disease reference.' });
  }
});

adminRouter.post('/ai-knowledge/faqs', async (req: AuthRequest, res) => {
  try {
    const parsed = faqItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please fill in question and verified answer.',
      });
      return;
    }
    const current = await getAiQuickFaqs();
    if (current.length >= 100) {
      res.status(400).json({ error: 'Maximum of 100 instant FAQs reached. Remove unused items first.' });
      return;
    }
    const nextItem = {
      id: createFaqId(),
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    const faqs = await saveAiQuickFaqs([nextItem, ...current]);
    await logAdminAction(req, 'ai_faq_created', 'ai_faq', nextItem.id, nextItem.question.slice(0, 80));
    res.status(201).json({ faq: nextItem, faqs });
  } catch (error) {
    console.error('Create AI FAQ error:', error);
    res.status(500).json({ error: 'Failed to add instant FAQ.' });
  }
});

adminRouter.put('/ai-knowledge/faqs/:id', async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id ?? '').trim();
    if (!id) {
      res.status(400).json({ error: 'Invalid FAQ ID.' });
      return;
    }
    const parsed = faqItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid FAQ update details.',
      });
      return;
    }
    const current = await getAiQuickFaqs();
    const idx = current.findIndex((item) => item.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'FAQ entry not found.' });
      return;
    }
    const updatedItem = {
      ...current[idx],
      ...parsed.data,
      id,
      updatedAt: new Date().toISOString(),
    };
    const nextList = [...current];
    nextList[idx] = updatedItem;
    const faqs = await saveAiQuickFaqs(nextList);
    await logAdminAction(req, 'ai_faq_updated', 'ai_faq', id, updatedItem.question.slice(0, 80));
    res.json({ faq: updatedItem, faqs });
  } catch (error) {
    console.error('Update AI FAQ error:', error);
    res.status(500).json({ error: 'Failed to update instant FAQ.' });
  }
});

adminRouter.delete('/ai-knowledge/faqs/:id', async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id ?? '').trim();
    const faqs = await deleteAiQuickFaq(id);
    await logAdminAction(req, 'ai_faq_deleted', 'ai_faq', id, 'Removed instant FAQ');
    res.json({ faqs });
  } catch (error) {
    console.error('Delete AI FAQ error:', error);
    res.status(500).json({ error: 'Failed to remove instant FAQ.' });
  }
});




