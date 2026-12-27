import { Router } from 'express';
import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  agriculturalArticles,
  cropDiseases,
  farmerStories,
  governmentSchemes,
  marketPrices,
  providerProfiles,
  serviceCategories,
  serviceListings,
  serviceReviews,
  supportedCrops,
} from '../../db/schema.ts';
import {
  INDIA_LOCATIONS,
  KARNATAKA_DISTRICTS,
  calculateDistanceKm,
  decodeWeatherCode,
  generateFarmingAdvisory,
  getDistrictCoords,
} from '../constants.ts';
import { getPublicPageSettings } from '../publicSettings.ts';
import { getDiseaseReferences } from '../aiKnowledge.ts';
import {
  getLiveFeedStatus,
  isLiveFeedConfigured,
  syncLiveMarketPrices,
} from '../agmarknet.ts';

export const publicRouter = Router();

publicRouter.get('/settings', async (_req, res) => {
  const settings = await getPublicPageSettings();
  res.json({ settings });
});

publicRouter.get('/districts', (_req, res) => {
  res.json({ districts: KARNATAKA_DISTRICTS, indiaLocations: INDIA_LOCATIONS });
});

// Supported active crops
publicRouter.get('/crops', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const crops = await db
      .select()
      .from(supportedCrops)
      .where(eq(supportedCrops.isActive, true))
      .orderBy(asc(supportedCrops.id));
    res.json({ crops });
  } catch (error) {
    console.error('Failed to load crops:', error);
    res.status(500).json({ error: 'Failed to load supported crops.' });
  }
});

// Crop details + active diseases
publicRouter.get('/crops/:slug', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const { slug } = req.params;
    const rows = await db
      .select()
      .from(supportedCrops)
      .where(eq(supportedCrops.slug, slug))
      .limit(1);
    if (rows.length === 0) {
      res.status(404).json({ error: 'Crop not found.' });
      return;
    }
    const crop = rows[0];
    const diseases = await db
      .select()
      .from(cropDiseases)
      .where(and(eq(cropDiseases.cropId, crop.id), eq(cropDiseases.isActive, true)))
      .orderBy(asc(cropDiseases.isHealthy), asc(cropDiseases.name));
    res.json({ crop, diseases });
  } catch (error) {
    console.error('Failed to load crop detail:', error);
    res.status(500).json({ error: 'Failed to load crop details.' });
  }
});

// Market prices with filters + trend history (non-blocking background AGMARKNET sync when DATA_GOV_API_KEY is set)
publicRouter.get('/market-prices', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    if (isLiveFeedConfigured()) {
      void syncLiveMarketPrices({ force: false }).catch(() => {});
    }

    const cropSlug = typeof req.query.crop === 'string' ? req.query.crop.trim() : '';
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions = [];
    if (cropSlug && cropSlug !== 'all') {
      conditions.push(eq(supportedCrops.slug, cropSlug));
    }
    if (district && district !== 'all') {
      conditions.push(ilike(marketPrices.district, `%${district}%`));
    }
    if (search) {
      conditions.push(
        or(
          ilike(marketPrices.mandiName, `%${search}%`),
          ilike(marketPrices.location, `%${search}%`),
          ilike(supportedCrops.nameEn, `%${search}%`),
        ),
      );
    }

    const rows = await db
      .select({
        id: marketPrices.id,
        cropId: marketPrices.cropId,
        cropSlug: supportedCrops.slug,
        cropName: supportedCrops.nameEn,
        cropNameKn: supportedCrops.nameKn,
        cropNameHi: supportedCrops.nameHi,
        mandiName: marketPrices.mandiName,
        location: marketPrices.location,
        district: marketPrices.district,
        state: marketPrices.state,
        minPrice: marketPrices.minPrice,
        maxPrice: marketPrices.maxPrice,
        modalPrice: marketPrices.modalPrice,
        priceUnit: marketPrices.priceUnit,
        sourceType: marketPrices.sourceType,
        priceDate: marketPrices.priceDate,
        updatedAt: marketPrices.updatedAt,
      })
      .from(marketPrices)
      .innerJoin(supportedCrops, eq(marketPrices.cropId, supportedCrops.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(marketPrices.priceDate), desc(marketPrices.updatedAt), asc(supportedCrops.nameEn));

    const liveFeedConfigured = isLiveFeedConfigured();
    const liveFeedStatus = getLiveFeedStatus();
    const hasLiveRows = rows.some((r) => r.sourceType === 'live');

    res.json({
      prices: rows,
      liveFeedConfigured,
      liveFeedStatus,
      dataNotice:
        liveFeedConfigured && hasLiveRows
          ? 'Live APMC/AGMARKNET rates synced from data.gov.in. Any Sample Data rows are clearly labeled.'
          : 'Sample Data records are clearly labeled until DATA_GOV_API_KEY is configured in server Secrets.',
    });
  } catch (error) {
    console.error('Failed to fetch market prices:', error);
    res.status(500).json({ error: 'Failed to load market prices.' });
  }
});

// Published government schemes
publicRouter.get('/schemes', async (req, res) => {
  try {
    const scope = typeof req.query.scope === 'string' ? req.query.scope : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions = [eq(governmentSchemes.isPublished, true)];
    if (scope === 'central' || scope === 'karnataka') {
      conditions.push(eq(governmentSchemes.scope, scope));
    }
    if (search) {
      conditions.push(
        or(
          ilike(governmentSchemes.name, `%${search}%`),
          ilike(governmentSchemes.description, `%${search}%`),
        )!,
      );
    }

    const schemes = await db
      .select()
      .from(governmentSchemes)
      .where(and(...conditions))
      .orderBy(desc(governmentSchemes.scope), asc(governmentSchemes.name));

    res.json({ schemes });
  } catch (error) {
    console.error('Failed to load schemes:', error);
    res.status(500).json({ error: 'Failed to load government schemes.' });
  }
});

// Agricultural knowledge articles
publicRouter.get('/articles', async (req, res) => {
  try {
    const cropSlug = typeof req.query.crop === 'string' ? req.query.crop : 'all';
    const conditions = [eq(agriculturalArticles.isPublished, true)];
    if (cropSlug && cropSlug !== 'all') {
      conditions.push(
        or(
          eq(agriculturalArticles.cropSlug, cropSlug),
          eq(agriculturalArticles.cropSlug, 'general'),
        )!,
      );
    }
    const articles = await db
      .select()
      .from(agriculturalArticles)
      .where(and(...conditions))
      .orderBy(desc(agriculturalArticles.createdAt));
    res.json({ articles });
  } catch (error) {
    console.error('Failed to fetch articles:', error);
    res.status(500).json({ error: 'Failed to load farming articles.' });
  }
});

// Service categories
publicRouter.get('/service-categories', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const categories = await db
      .select()
      .from(serviceCategories)
      .orderBy(asc(serviceCategories.nameEn));
    res.json({ categories });
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    res.status(500).json({ error: 'Failed to load service categories.' });
  }
});

// Public approved agricultural service listings (category + farmer location aware)
publicRouter.get('/services', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const categorySlug =
      typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const rawDistrict =
      typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const targetDistrict = rawDistrict && rawDistrict !== 'all' ? rawDistrict : '';
    const strictDistrict = req.query.strictDistrict === 'true';

    const latParam = typeof req.query.lat === 'string' ? Number(req.query.lat) : NaN;
    const lngParam = typeof req.query.lng === 'string' ? Number(req.query.lng) : NaN;
    const hasGpsCoords = Number.isFinite(latParam) && Number.isFinite(lngParam);
    const refCoords = hasGpsCoords
      ? { lat: latParam, lng: lngParam }
      : targetDistrict
        ? getDistrictCoords(targetDistrict)
        : null;

    const conditions = [
      eq(serviceListings.approvalStatus, 'approved'),
      eq(serviceListings.isAvailable, true),
    ];
    if (categorySlug && categorySlug !== 'all') {
      conditions.push(eq(serviceCategories.slug, categorySlug));
    }
    if (strictDistrict && targetDistrict) {
      conditions.push(ilike(serviceListings.district, targetDistrict));
    }
    if (search) {
      conditions.push(
        or(
          ilike(serviceListings.serviceName, `%${search}%`),
          ilike(serviceListings.description, `%${search}%`),
          ilike(serviceListings.district, `%${search}%`),
        )!,
      );
    }

    const rows = await db
      .select({
        id: serviceListings.id,
        providerId: serviceListings.providerId,
        businessName: providerProfiles.businessName,
        verificationStatus: providerProfiles.verificationStatus,
        categoryId: serviceListings.categoryId,
        categorySlug: serviceCategories.slug,
        categoryName: serviceCategories.nameEn,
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
      })
      .from(serviceListings)
      .innerJoin(providerProfiles, eq(serviceListings.providerId, providerProfiles.id))
      .innerJoin(serviceCategories, eq(serviceListings.categoryId, serviceCategories.id))
      .where(and(...conditions))
      .orderBy(desc(serviceListings.createdAt));

    const ratingsAgg = await db
      .select({
        listingId: serviceReviews.listingId,
        avgRating: sql<number>`ROUND(AVG(${serviceReviews.rating})::numeric, 1)::float`,
        reviewCount: sql<number>`COUNT(*)::int`,
      })
      .from(serviceReviews)
      .groupBy(serviceReviews.listingId);

    const ratingsMap = new Map(ratingsAgg.map((r) => [r.listingId, r]));
    const normalizedDistrict = targetDistrict.toLowerCase();

    const enriched = rows
      .map((item) => {
        const rating = ratingsMap.get(item.id);
        const isLocalDistrict = Boolean(
          normalizedDistrict && item.district.trim().toLowerCase() === normalizedDistrict,
        );
        return {
          ...item,
          avgRating: rating?.avgRating ?? 0,
          reviewCount: rating?.reviewCount ?? 0,
          isLocalDistrict,
          distanceKm: refCoords
            ? calculateDistanceKm(refCoords.lat, refCoords.lng, item.latitude, item.longitude)
            : null,
        };
      })
      .sort((a, b) => {
        if (a.isLocalDistrict !== b.isLocalDistrict) {
          return a.isLocalDistrict ? -1 : 1;
        }
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        return 0;
      });

    const matchedLocalCount = enriched.filter((item) => item.isLocalDistrict).length;
    const fallbackUsed =
      Boolean(targetDistrict) && !strictDistrict && matchedLocalCount === 0 && enriched.length > 0;

    res.json({
      services: enriched,
      targetDistrict: targetDistrict || null,
      matchedLocalCount,
      fallbackUsed,
    });
  } catch (error) {
    console.error('Failed to fetch services:', error);
    res.status(500).json({ error: 'Failed to load nearby services.' });
  }
});

// Track provider view safely & return reviews for a single approved listing
publicRouter.get('/services/:id/reviews', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }

    const listingRows = await db
      .select({ providerId: serviceListings.providerId })
      .from(serviceListings)
      .where(and(eq(serviceListings.id, id), eq(serviceListings.approvalStatus, 'approved')))
      .limit(1);

    if (listingRows.length > 0) {
      await db
        .update(providerProfiles)
        .set({ profileViews: sql`${providerProfiles.profileViews} + 1` })
        .where(eq(providerProfiles.id, listingRows[0].providerId));
    }

    const reviews = await db
      .select({
        id: serviceReviews.id,
        farmerName: serviceReviews.farmerName,
        rating: serviceReviews.rating,
        comment: serviceReviews.comment,
        createdAt: serviceReviews.createdAt,
      })
      .from(serviceReviews)
      .where(eq(serviceReviews.listingId, id))
      .orderBy(desc(serviceReviews.createdAt));

    res.json({ reviews });
  } catch (error) {
    console.error('Failed to load reviews:', error);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

// Live weather via Open-Meteo (zero fabricated values)
publicRouter.get('/weather', async (req, res) => {
  try {
    const district =
      typeof req.query.district === 'string' && req.query.district.trim()
        ? req.query.district.trim()
        : 'Bengaluru Rural';
    const latParam = typeof req.query.lat === 'string' ? Number(req.query.lat) : NaN;
    const lngParam = typeof req.query.lng === 'string' ? Number(req.query.lng) : NaN;
    const fallback = getDistrictCoords(district);
    const lat = Number.isFinite(latParam) ? latParam : fallback.lat;
    const lng = Number.isFinite(lngParam) ? lngParam : fallback.lng;

    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', lat.toFixed(4));
    url.searchParams.set('longitude', lng.toFixed(4));
    url.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
    );
    url.searchParams.set(
      'daily',
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
    );
    url.searchParams.set('forecast_days', '5');
    url.searchParams.set('timezone', 'Asia/Kolkata');

    const response = await fetch(url.toString(), {
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      res.status(502).json({
        error: 'Live weather service is temporarily unavailable. Please try again.',
      });
      return;
    }

    const payload = (await response.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
        wind_speed_10m_max?: number[];
      };
    };

    const current = payload.current ?? {};
    const daily = payload.daily ?? {};
    const rainProbability = daily.precipitation_probability_max?.[0] ?? 0;
    const temperature = current.temperature_2m ?? 0;
    const humidity = Math.round(current.relative_humidity_2m ?? 0);
    const windSpeed = current.wind_speed_10m ?? 0;
    const condition = decodeWeatherCode(current.weather_code ?? 0);

    const forecast = (daily.time ?? []).map((date, idx) => ({
      date,
      condition: decodeWeatherCode(daily.weather_code?.[idx] ?? 0),
      tempMax: Math.round((daily.temperature_2m_max?.[idx] ?? 0) * 10) / 10,
      tempMin: Math.round((daily.temperature_2m_min?.[idx] ?? 0) * 10) / 10,
      rainProbability: daily.precipitation_probability_max?.[idx] ?? 0,
      windSpeedMax: daily.wind_speed_10m_max?.[idx] ?? 0,
    }));

    const advisory = generateFarmingAdvisory({
      temperature,
      humidity,
      rainProbability,
      windSpeed,
    });

    res.json({
      location: Number.isFinite(latParam) ? 'Current Location' : district,
      latitude: lat,
      longitude: lng,
      source: 'Open-Meteo Live Weather',
      current: {
        temperature: Math.round(temperature * 10) / 10,
        humidity,
        rainProbability,
        windSpeed: Math.round(windSpeed * 10) / 10,
        condition,
        precipitationMm: current.precipitation ?? 0,
      },
      forecast,
      advisory,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Weather fetch error:', error);
    res.status(502).json({
      error: 'Unable to fetch live weather right now. Please try again later.',
    });
  }
});

// Read-only published Farmer Success Stories (Admin-managed)
publicRouter.get('/stories', async (_req, res) => {
  try {
    const stories = await db
      .select({
        id: farmerStories.id,
        authorName: farmerStories.authorName,
        location: farmerStories.location,
        cropSlug: farmerStories.cropSlug,
        quote: farmerStories.quote,
        imageUrl: farmerStories.imageUrl,
        isSample: farmerStories.isSample,
        isPublished: farmerStories.isPublished,
        createdAt: farmerStories.createdAt,
        updatedAt: farmerStories.updatedAt,
      })
      .from(farmerStories)
      .where(eq(farmerStories.isPublished, true))
      .orderBy(asc(farmerStories.isSample), desc(farmerStories.updatedAt));
    res.json({ stories });
  } catch (error) {
    console.error('Failed to load farmer stories:', error);
    res.status(500).json({ error: 'Failed to load farmer stories.' });
  }
});

// Public disease visual comparison cards (Admin-managed)
publicRouter.get('/disease-references', async (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const references = await getDiseaseReferences();
    res.json({ references });
  } catch (error) {
    console.error('Failed to load disease references:', error);
    res.status(500).json({ error: 'Failed to load disease references.' });
  }
});

// Public AI crop scan is strictly gated behind login
publicRouter.post('/crop-scan', (_req, res) => {
  res.status(401).json({
    error: 'Login required. Please sign in to use the AI Crop Disease Scanner.',
    code: 'LOGIN_REQUIRED',
  });
});
