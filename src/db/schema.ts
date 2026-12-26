import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// --- Authentication & Role Access ---

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default(''),
  phone: text('phone').default(''),
  avatarUrl: text('avatar_url').default(''),
  preferredLanguage: text('preferred_language').notNull().default('en'), // en | kn | hi
  location: text('location').default(''),
  district: text('district').notNull().default('Bengaluru Rural'),
  status: text('status').notNull().default('active'), // active | suspended
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userSessions = pgTable('user_sessions', {
  id: serial('id').primaryKey(),
  tokenHash: text('token_hash').notNull().unique(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  rememberMe: boolean('remember_me').notNull().default(false),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userRoles = pgTable('user_roles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  role: text('role').notNull().default('farmer'), // farmer | provider | admin
  assignedAt: timestamp('assigned_at').defaultNow().notNull(),
});

// --- Farmer & Farms ---

export const farmerProfiles = pgTable('farmer_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  village: text('village').default(''),
  district: text('district').notNull().default('Bengaluru Rural'),
  state: text('state').notNull().default('Karnataka'),
  totalLandArea: doublePrecision('total_land_area').notNull().default(0),
  preferredUnit: text('preferred_unit').notNull().default('acre'),
  primaryCropSlug: text('primary_crop_slug').default('rice'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const supportedCrops = pgTable('supported_crops', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(), // rice | tomato | maize | cotton | ragi | sugarcane
  nameEn: text('name_en').notNull(),
  nameKn: text('name_kn').notNull(),
  nameHi: text('name_hi').notNull(),
  scientificName: text('scientific_name').default(''),
  description: text('description').notNull(),
  idealSeason: text('ideal_season').notNull(),
  soilType: text('soil_type').notNull(),
  waterRequirement: text('water_requirement').notNull(),
  temperatureRange: text('temperature_range').notNull(),
  harvestDays: text('harvest_days').notNull(),
  growingGuide: text('growing_guide').notNull(),
  imageUrl: text('image_url').default(''),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const farms = pgTable('farms', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  location: text('location').notNull(),
  district: text('district').notNull().default('Bengaluru Rural'),
  landArea: doublePrecision('land_area').notNull(),
  areaUnit: text('area_unit').notNull().default('acre'), // acre | hectare
  cropId: integer('crop_id')
    .references(() => supportedCrops.id)
    .notNull(),
  cropSeason: text('crop_season').notNull().default('Kharif'),
  plantingDate: text('planting_date').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- AI Crop Detection & Disease Catalogue ---

export const cropDiseases = pgTable('crop_diseases', {
  id: serial('id').primaryKey(),
  cropId: integer('crop_id')
    .references(() => supportedCrops.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameKn: text('name_kn').notNull().default(''),
  nameHi: text('name_hi').notNull().default(''),
  isHealthy: boolean('is_healthy').notNull().default(false),
  severity: text('severity').notNull().default('moderate'), // none | low | moderate | high
  symptoms: text('symptoms').notNull(),
  causes: text('causes').notNull(),
  organicTreatment: text('organic_treatment').notNull(),
  chemicalTreatment: text('chemical_treatment').notNull(),
  prevention: text('prevention').notNull(),
  farmingAdvice: text('farming_advice').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cropScans = pgTable('crop_scans', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  requestedCropSlug: text('requested_crop_slug').notNull().default('auto'),
  imageData: text('image_data').notNull(),
  detectedCropSlug: text('detected_crop_slug').default(''),
  detectedCropName: text('detected_crop_name').default(''),
  diseaseId: integer('disease_id').references(() => cropDiseases.id, {
    onDelete: 'set null',
  }),
  diseaseName: text('disease_name').default(''),
  isHealthy: boolean('is_healthy').notNull().default(false),
  confidence: doublePrecision('confidence').notNull().default(0),
  severity: text('severity').notNull().default('unknown'),
  modelVersion: text('model_version').notNull().default('gemini-helium'),
  isLowConfidence: boolean('is_low_confidence').notNull().default(false),
  status: text('status').notNull().default('completed'), // completed | low_confidence | failed
  aiSummary: text('ai_summary').default(''),
  symptoms: text('symptoms').default(''),
  causes: text('causes').default(''),
  organicTreatment: text('organic_treatment').default(''),
  chemicalTreatment: text('chemical_treatment').default(''),
  prevention: text('prevention').default(''),
  farmingAdvice: text('farming_advice').default(''),
  language: text('language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- Service Provider Directory ---

export const serviceCategories = pgTable('service_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameKn: text('name_kn').notNull(),
  nameHi: text('name_hi').notNull(),
  iconName: text('icon_name').notNull().default('store'),
});

export const providerProfiles = pgTable('provider_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  businessName: text('business_name').notNull(),
  logoUrl: text('logo_url').default(''),
  description: text('description').default(''),
  address: text('address').default(''),
  district: text('district').notNull().default('Bengaluru Rural'),
  phone: text('phone').default(''),
  email: text('email').default(''),
  latitude: doublePrecision('latitude').notNull().default(12.9716),
  longitude: doublePrecision('longitude').notNull().default(77.5946),
  workingHours: text('working_hours').default('8:00 AM - 7:00 PM'),
  verificationStatus: text('verification_status').notNull().default('pending'), // pending | verified | rejected
  profileViews: integer('profile_views').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const serviceListings = pgTable('service_listings', {
  id: serial('id').primaryKey(),
  providerId: integer('provider_id')
    .references(() => providerProfiles.id, { onDelete: 'cascade' })
    .notNull(),
  categoryId: integer('category_id')
    .references(() => serviceCategories.id)
    .notNull(),
  serviceName: text('service_name').notNull(),
  description: text('description').notNull(),
  address: text('address').notNull(),
  district: text('district').notNull().default('Bengaluru Rural'),
  contactNumber: text('contact_number').notNull(),
  latitude: doublePrecision('latitude').notNull().default(12.9716),
  longitude: doublePrecision('longitude').notNull().default(77.5946),
  availableProducts: text('available_products').default(''),
  pricingInfo: text('pricing_info').default(''),
  workingHours: text('working_hours').default('8:00 AM - 7:00 PM'),
  imageUrl: text('image_url').default(''),
  isAvailable: boolean('is_available').notNull().default(true),
  approvalStatus: text('approval_status').notNull().default('pending'), // pending | approved | rejected
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const serviceEnquiries = pgTable('service_enquiries', {
  id: serial('id').primaryKey(),
  listingId: integer('listing_id')
    .references(() => serviceListings.id, { onDelete: 'cascade' })
    .notNull(),
  providerId: integer('provider_id')
    .references(() => providerProfiles.id, { onDelete: 'cascade' })
    .notNull(),
  farmerId: integer('farmer_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  farmerName: text('farmer_name').notNull(),
  farmerPhone: text('farmer_phone').default(''),
  message: text('message').notNull(),
  providerResponse: text('provider_response').default(''),
  status: text('status').notNull().default('open'), // open | answered | accepted | rejected
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const serviceReviews = pgTable('service_reviews', {
  id: serial('id').primaryKey(),
  listingId: integer('listing_id')
    .references(() => serviceListings.id, { onDelete: 'cascade' })
    .notNull(),
  farmerId: integer('farmer_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  farmerName: text('farmer_name').notNull(),
  rating: integer('rating').notNull(), // 1-5
  comment: text('comment').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- Agricultural Information ---

export const marketPrices = pgTable('market_prices', {
  id: serial('id').primaryKey(),
  cropId: integer('crop_id')
    .references(() => supportedCrops.id, { onDelete: 'cascade' })
    .notNull(),
  mandiName: text('mandi_name').notNull(),
  location: text('location').notNull(),
  district: text('district').notNull(),
  state: text('state').notNull().default('Karnataka'),
  minPrice: integer('min_price').notNull(),
  maxPrice: integer('max_price').notNull(),
  modalPrice: integer('modal_price').notNull(),
  priceUnit: text('price_unit').notNull().default('INR / Quintal'),
  sourceType: text('source_type').notNull().default('sample'), // sample | live | delayed | admin
  priceDate: text('price_date').notNull(), // YYYY-MM-DD
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const savedMarkets = pgTable(
  'saved_markets',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    cropId: integer('crop_id')
      .references(() => supportedCrops.id, { onDelete: 'cascade' })
      .notNull(),
    mandiName: text('mandi_name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_markets_unique_idx').on(table.userId, table.cropId, table.mandiName)],
);

export const governmentSchemes = pgTable('government_schemes', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameKn: text('name_kn').default(''),
  nameHi: text('name_hi').default(''),
  scope: text('scope').notNull().default('central'), // central | karnataka
  description: text('description').notNull(),
  eligibility: text('eligibility').notNull(),
  benefits: text('benefits').notNull(),
  requiredDocuments: text('required_documents').notNull(),
  applicationProcedure: text('application_procedure').notNull(),
  officialUrl: text('official_url').notNull(),
  lastVerifiedDate: text('last_verified_date').notNull(),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const savedSchemes = pgTable(
  'saved_schemes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    schemeId: integer('scheme_id')
      .references(() => governmentSchemes.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_schemes_unique_idx').on(table.userId, table.schemeId)],
);

export const agriculturalArticles = pgTable('agricultural_articles', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  cropSlug: text('crop_slug').notNull().default('general'),
  category: text('category').notNull().default('Tip'),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const savedArticles = pgTable(
  'saved_articles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    articleId: integer('article_id')
      .references(() => agriculturalArticles.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_articles_unique_idx').on(table.userId, table.articleId)],
);

// --- Profit Calculator ---

export const profitCalculations = pgTable('profit_calculations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  cropId: integer('crop_id')
    .references(() => supportedCrops.id)
    .notNull(),
  landArea: doublePrecision('land_area').notNull(),
  areaUnit: text('area_unit').notNull().default('acre'),
  seedCost: doublePrecision('seed_cost').notNull().default(0),
  fertilizerCost: doublePrecision('fertilizer_cost').notNull().default(0),
  pesticideCost: doublePrecision('pesticide_cost').notNull().default(0),
  labourCost: doublePrecision('labour_cost').notNull().default(0),
  irrigationCost: doublePrecision('irrigation_cost').notNull().default(0),
  otherCost: doublePrecision('other_cost').notNull().default(0),
  expectedYield: doublePrecision('expected_yield').notNull(),
  marketPrice: doublePrecision('market_price').notNull(),
  totalInvestment: doublePrecision('total_investment').notNull(),
  expectedRevenue: doublePrecision('expected_revenue').notNull(),
  netProfit: doublePrecision('net_profit').notNull(),
  roi: doublePrecision('roi').notNull().default(0),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- AI Assistant Chat ---

export const chatConversations = pgTable('chat_conversations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull().default('New Conversation'),
  language: text('language').notNull().default('en'),
  cropSlug: text('crop_slug').default('general'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id')
    .references(() => chatConversations.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(), // user | assistant
  content: text('content').notNull(),
  imageData: text('image_data').default(''),
  language: text('language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- Weather, Notifications & Admin ---

export const weatherRecords = pgTable('weather_records', {
  id: serial('id').primaryKey(),
  district: text('district').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  temperature: doublePrecision('temperature').notNull(),
  humidity: integer('humidity').notNull(),
  rainProbability: integer('rain_probability').notNull(),
  windSpeed: doublePrecision('wind_speed').notNull(),
  condition: text('condition').notNull(),
  advisory: text('advisory').notNull(),
  fetchedAt: timestamp('fetched_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => profiles.id, { onDelete: 'cascade' }),
  targetRole: text('target_role').notNull().default('all'), // all | farmer | provider | admin
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('info'), // info | alert | scheme | enquiry
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminActivityLogs = pgTable('admin_activity_logs', {
  id: serial('id').primaryKey(),
  adminUserId: integer('admin_user_id').references(() => profiles.id, {
    onDelete: 'set null',
  }),
  adminEmail: text('admin_email').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').default(''),
  details: text('details').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  description: text('description').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const farmerStories = pgTable('farmer_stories', {
  id: serial('id').primaryKey(),
  authorName: text('author_name').notNull(),
  location: text('location').notNull(),
  cropSlug: text('crop_slug').notNull().default('general'),
  quote: text('quote').notNull(),
  imageUrl: text('image_url').default(''),
  isSample: boolean('is_sample').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
