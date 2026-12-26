import { and, eq, inArray } from 'drizzle-orm';
import { db, getDbConnectionMeta } from './index.ts';
import {
  profiles,
  providerProfiles,
  serviceCategories,
  serviceListings,
  userRoles,
} from './schema.ts';

interface SeedCategory {
  slug: string;
  nameEn: string;
  nameKn: string;
  nameHi: string;
  iconName: string;
}

interface SeedServiceListing {
  categorySlug: string;
  serviceName: string;
  description: string;
  address: string;
  district: string;
  contactNumber: string;
  latitude: number;
  longitude: number;
  availableProducts: string;
  pricingInfo: string;
  workingHours: string;
}

const DEMO_PROVIDER_UID = 'dartimitr-demo-provider';
const DEMO_PROVIDER_EMAIL = 'demo-directory@dartimitr.local';

const CORE_CATEGORIES: SeedCategory[] = [
  {
    slug: 'seed-shops',
    nameEn: 'Seed Shops',
    nameKn: 'ಬೀಜ ಅಂಗಡಿಗಳು',
    nameHi: 'बीज दुकानें',
    iconName: 'sprout',
  },
  {
    slug: 'fertilizer-shops',
    nameEn: 'Fertilizer Shops',
    nameKn: 'ರಸಗೊಬ್ಬರ ಅಂಗಡಿಗಳು',
    nameHi: 'उर्वरक दुकानें',
    iconName: 'package',
  },
  {
    slug: 'pesticide-shops',
    nameEn: 'Pesticide Shops',
    nameKn: 'ಕೀಟನಾಶಕ ಅಂಗಡಿಗಳು',
    nameHi: 'कीटनाशक दुकानें',
    iconName: 'shield',
  },
  {
    slug: 'tractor-rentals',
    nameEn: 'Tractor Rentals',
    nameKn: 'ಟ್ರಾಕ್ಟರ್ ಬಾಡಿಗೆ',
    nameHi: 'ट्रैक्टर किराया',
    iconName: 'tractor',
  },
  {
    slug: 'machinery-rentals',
    nameEn: 'Machinery Rentals',
    nameKn: 'ಕೃಷಿ ಯಂತ್ರೋಪಕರಣ ಬಾಡಿಗೆ',
    nameHi: 'कृषि मशीनरी किराया',
    iconName: 'wrench',
  },
  {
    slug: 'soil-testing-labs',
    nameEn: 'Soil Testing Labs',
    nameKn: 'ಮಣ್ಣು ಪರೀಕ್ಷಾ ಕೇಂದ್ರ',
    nameHi: 'मिट्टी जांच प्रयोगशाला',
    iconName: 'flask-conical',
  },
  {
    slug: 'irrigation-equipment',
    nameEn: 'Irrigation Equipment',
    nameKn: 'ನೀರಾವರಿ ಉಪಕರಣಗಳು',
    nameHi: 'सिंचाई उपकरण',
    iconName: 'droplets',
  },
  {
    slug: 'cold-storage',
    nameEn: 'Cold Storage',
    nameKn: 'ಶೀತಲ ಗೃಹ',
    nameHi: 'कोल्ड स्टोरेज',
    iconName: 'snowflake',
  },
  {
    slug: 'equipment-stores',
    nameEn: 'Agri Equipment Stores',
    nameKn: 'ಕೃಷಿ ಉಪಕರಣ ಅಂಗಡಿ',
    nameHi: 'कृषि उपकरण स्टोर',
    iconName: 'store',
  },
];

const DEMO_SERVICE_LISTINGS: SeedServiceListing[] = [
  {
    categorySlug: 'seed-shops',
    serviceName: 'Sri Kaveri Certified Seed Kendra (Demo)',
    description:
      'Demo listing: Government-certified paddy, ragi, maize, tomato, and cotton seeds with germination test certificates and seasonal sowing guidance.',
    address: 'APMC Yard Road, Mandya',
    district: 'Mandya',
    contactNumber: '9845011201',
    latitude: 12.5218,
    longitude: 76.8951,
    availableProducts: 'Jyothi Paddy, GPU-28 Ragi, Hybrid Maize, Arka Rakshak Tomato seeds',
    pricingInfo: 'Starts ₹180 / kg',
    workingHours: '8:00 AM - 7:00 PM',
  },
  {
    categorySlug: 'fertilizer-shops',
    serviceName: 'Annapoorna Fertilizer & Bio-Inputs (Demo)',
    description:
      'Demo listing: Balanced NPK, urea, DAP, zinc sulphate, vermicompost, and organic bio-fertilizers with soil-based dosage advice.',
    address: 'Market Circle, Devanahalli',
    district: 'Bengaluru Rural',
    contactNumber: '9845011202',
    latitude: 13.247,
    longitude: 77.7115,
    availableProducts: 'NPK 19:19:19, DAP, Potash, Neem Cake, Vermicompost',
    pricingInfo: 'MRP + free local pickup',
    workingHours: '7:30 AM - 7:30 PM',
  },
  {
    categorySlug: 'pesticide-shops',
    serviceName: 'GreenShield Crop Protection Hub (Demo)',
    description:
      'Demo listing: Genuine fungicides, neem-based biopesticides, sticky traps, and IPM advisory for blast, blight, rust, and bollworm management.',
    address: 'MG Road Agri Market, Kolar',
    district: 'Kolar',
    contactNumber: '9845011203',
    latitude: 13.1367,
    longitude: 78.1292,
    availableProducts: 'Neem Oil, Trichoderma, Copper Oxychloride, Yellow Sticky Traps',
    pricingInfo: 'Starts ₹220 / bottle',
    workingHours: '8:30 AM - 7:00 PM',
  },
  {
    categorySlug: 'tractor-rentals',
    serviceName: 'Nandi Tractor & Plough Rentals (Demo)',
    description:
      'Demo listing: On-demand 45–55 HP tractors with rotavator, cultivator, disc plough, and trailer attachments with experienced operators.',
    address: 'NH-48 Highway Junction, Tumakuru',
    district: 'Tumakuru',
    contactNumber: '9845011204',
    latitude: 13.3379,
    longitude: 77.1173,
    availableProducts: '50 HP Tractor, 7-ft Rotavator, Disc Plough, 2-Wheel Trailer',
    pricingInfo: '₹900 / hour (fuel included)',
    workingHours: '6:00 AM - 8:00 PM',
  },
  {
    categorySlug: 'machinery-rentals',
    serviceName: 'Sahyadri Custom Hiring Machinery (Demo)',
    description:
      'Demo listing: Combine harvesters, maize shellers, seed drills, power tillers, and battery boom sprayers available for daily booking.',
    address: 'PB Road Industrial Estate, Haveri',
    district: 'Haveri',
    contactNumber: '9845011205',
    latitude: 14.7951,
    longitude: 75.3991,
    availableProducts: 'Combine Harvester, Power Tiller, Seed Drill, Maize Sheller',
    pricingInfo: '₹1,400 / acre harvester',
    workingHours: '6:30 AM - 7:30 PM',
  },
  {
    categorySlug: 'soil-testing-labs',
    serviceName: 'KVK Soil & Water Testing Lab (Demo)',
    description:
      'Demo listing: Rapid lab analysis for soil pH, EC, NPK, organic carbon, and micronutrients with printable fertilizer recommendation cards.',
    address: 'Krishi Nagar Extension, Mysuru',
    district: 'Mysuru',
    contactNumber: '9845011206',
    latitude: 12.2958,
    longitude: 76.6394,
    availableProducts: 'NPK Soil Test, pH & EC Report, Irrigation Water Salinity Test',
    pricingInfo: '₹150 / sample report',
    workingHours: '9:00 AM - 5:30 PM',
  },
  {
    categorySlug: 'irrigation-equipment',
    serviceName: 'JalMitra Drip & Sprinkler Systems (Demo)',
    description:
      'Demo listing: Subsidy-compatible drip irrigation kits, HDPE sprinkler pipes, venturi injectors, and on-field installation support.',
    address: 'Udyambag Main Road, Belagavi',
    district: 'Belagavi',
    contactNumber: '9845011207',
    latitude: 15.8497,
    longitude: 74.4977,
    availableProducts: '16mm Drip Laterals, Screen Filters, Sprinkler Nozzles, Sub-main Pipes',
    pricingInfo: '₹14,500 / acre basic kit',
    workingHours: '9:00 AM - 6:30 PM',
  },
  {
    categorySlug: 'cold-storage',
    serviceName: 'Deccan Fresh Cold Storage & Ripening (Demo)',
    description:
      'Demo listing: Temperature-controlled chambers for tomatoes, vegetables, seed lots, and perishable produce with daily crate tracking.',
    address: 'Station Road, Raichur',
    district: 'Raichur',
    contactNumber: '9845011208',
    latitude: 16.212,
    longitude: 77.3439,
    availableProducts: '2°C–10°C Produce Chambers, Dry Grain Bays, Crate Weighing',
    pricingInfo: '₹45 / crate / month',
    workingHours: 'Open 24 Hours',
  },
  {
    categorySlug: 'equipment-stores',
    serviceName: 'Raitha Tools & Agri Equipment Store (Demo)',
    description:
      'Demo listing: Knapsack sprayers, solar traps, brush cutters, tarpaulins, moisture meters, and certified replacement spares with warranty.',
    address: 'B.M. Road, Ramanagara',
    district: 'Ramanagara',
    contactNumber: '9845011209',
    latitude: 12.7159,
    longitude: 77.2814,
    availableProducts: 'Battery Sprayer, Tarpaulin Sheets, Brush Cutter, Moisture Meter',
    pricingInfo: 'Sprayers from ₹2,600',
    workingHours: '8:30 AM - 7:30 PM',
  },
];

async function ensureDemoProviderId(): Promise<number> {
  await db
    .insert(profiles)
    .values({
      uid: DEMO_PROVIDER_UID,
      email: DEMO_PROVIDER_EMAIL,
      fullName: 'DartiMitr Demo Agri Services',
      phone: '9845011200',
      preferredLanguage: 'en',
      location: 'Bengaluru Rural',
      district: 'Bengaluru Rural',
      status: 'active',
      onboardingCompleted: true,
      passwordHash: null, // Directory-only profile; cannot be signed into with a password
    })
    .onConflictDoNothing({ target: profiles.uid });

  const [userRow] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.uid, DEMO_PROVIDER_UID))
    .limit(1);

  if (!userRow) {
    throw new Error('Could not resolve demo directory user profile.');
  }

  await db
    .insert(userRoles)
    .values({ userId: userRow.id, role: 'provider' })
    .onConflictDoNothing({ target: userRoles.userId });

  await db
    .insert(providerProfiles)
    .values({
      userId: userRow.id,
      businessName: 'DartiMitr Demo Agri Services',
      description: 'Sample verified directory listings covering all 9 agricultural service categories.',
      address: 'Market Circle, Devanahalli',
      district: 'Bengaluru Rural',
      phone: '9845011200',
      email: DEMO_PROVIDER_EMAIL,
      latitude: 13.247,
      longitude: 77.7115,
      workingHours: '8:00 AM - 7:00 PM',
      verificationStatus: 'verified',
    })
    .onConflictDoNothing({ target: providerProfiles.userId });

  const [providerRow] = await db
    .select({ id: providerProfiles.id })
    .from(providerProfiles)
    .where(eq(providerProfiles.userId, userRow.id))
    .limit(1);

  if (!providerRow) {
    throw new Error('Could not resolve demo provider profile.');
  }

  return providerRow.id;
}

export interface SeedServicesResult {
  skipped?: boolean;
  categoriesEnsured: number;
  servicesEnsured: number;
  error?: string;
}

export async function seedCategoriesAndDemoServices(options?: {
  onlyTcp?: boolean;
}): Promise<SeedServicesResult> {
  const meta = getDbConnectionMeta();

  if (options?.onlyTcp && meta.isUnixSocket) {
    return { skipped: true, categoriesEnsured: 0, servicesEnsured: 0 };
  }

  try {
    await db
      .insert(serviceCategories)
      .values(CORE_CATEGORIES)
      .onConflictDoNothing({ target: serviceCategories.slug });

    const categorySlugs = CORE_CATEGORIES.map((c) => c.slug);
    const categories = await db
      .select({ id: serviceCategories.id, slug: serviceCategories.slug })
      .from(serviceCategories)
      .where(inArray(serviceCategories.slug, categorySlugs));

    const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));
    const demoProviderId = await ensureDemoProviderId();

    let servicesEnsured = 0;
    for (const item of DEMO_SERVICE_LISTINGS) {
      const categoryId = categoryIdBySlug.get(item.categorySlug);
      if (!categoryId) continue;

      const existing = await db
        .select({ id: serviceListings.id })
        .from(serviceListings)
        .where(
          and(
            eq(serviceListings.categoryId, categoryId),
            eq(serviceListings.serviceName, item.serviceName),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        servicesEnsured += 1;
        continue;
      }

      await db.insert(serviceListings).values({
        providerId: demoProviderId,
        categoryId,
        serviceName: item.serviceName,
        description: item.description,
        address: item.address,
        district: item.district,
        contactNumber: item.contactNumber,
        latitude: item.latitude,
        longitude: item.longitude,
        availableProducts: item.availableProducts,
        pricingInfo: item.pricingInfo,
        workingHours: item.workingHours,
        imageUrl: '',
        isAvailable: true,
        approvalStatus: 'approved',
      });
      servicesEnsured += 1;
    }

    console.log(
      `Service categories & demo listings verified (mode=${meta.mode}, categories=${categories.length}, services=${servicesEnsured}).`,
    );

    return {
      categoriesEnsured: categories.length,
      servicesEnsured,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Service seed warning (mode=${meta.mode}):`, message);
    return {
      categoriesEnsured: 0,
      servicesEnsured: 0,
      error: message,
    };
  }
}
