export type AppRole = 'farmer' | 'provider' | 'admin';
export type Language = 'en' | 'kn' | 'hi' | 'mr' | 'te';

export interface PublicPageSettings {
  publicAccessEnabled: boolean;
  showCrops: boolean;
  showAiScan: boolean;
  showMarketPrices: boolean;
  showWeather: boolean;
  showServices: boolean;
  showSchemes: boolean;
  allowPublicRegistration: boolean;
  announcement: string;
  supportPhone?: string;
  supportEmail?: string;
}

export interface AppUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  preferredLanguage: Language;
  location: string | null;
  district: string;
  status: string;
  onboardingCompleted: boolean;
  role: AppRole;
}

export interface FarmerProfile {
  id: number;
  userId: number;
  village: string | null;
  district: string;
  state: string;
  totalLandArea: number;
  preferredUnit: 'acre' | 'hectare';
  primaryCropSlug: string | null;
}

export interface ProviderProfile {
  id: number;
  userId: number;
  businessName: string;
  logoUrl: string | null;
  description: string | null;
  address: string | null;
  district: string;
  phone: string | null;
  email: string | null;
  latitude: number;
  longitude: number;
  workingHours: string | null;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  profileViews: number;
}

export interface Crop {
  id: number;
  slug: string;
  nameEn: string;
  nameKn: string;
  nameHi: string;
  scientificName: string | null;
  description: string;
  idealSeason: string;
  soilType: string;
  waterRequirement: string;
  temperatureRange: string;
  harvestDays: string;
  growingGuide: string;
  imageUrl: string | null;
  isActive: boolean;
}

export interface CropDisease {
  id: number;
  cropId: number;
  slug: string;
  name: string;
  nameKn: string;
  nameHi: string;
  isHealthy: boolean;
  severity: 'none' | 'low' | 'moderate' | 'high';
  symptoms: string;
  causes: string;
  organicTreatment: string;
  chemicalTreatment: string;
  prevention: string;
  farmingAdvice: string;
  isActive: boolean;
}

export interface Farm {
  id: number;
  name: string;
  location: string;
  district: string;
  landArea: number;
  areaUnit: 'acre' | 'hectare';
  cropId: number;
  cropSlug: string;
  cropName: string;
  cropSeason: string;
  plantingDate: string | null;
  createdAt: string;
}

export interface CropScan {
  id: number;
  requestedCropSlug: string;
  imageData: string;
  detectedCropSlug: string | null;
  detectedCropName: string | null;
  diseaseId: number | null;
  diseaseName: string | null;
  isHealthy: boolean;
  confidence: number;
  severity: string;
  modelVersion: string;
  isLowConfidence: boolean;
  status: 'completed' | 'low_confidence' | 'failed';
  aiSummary: string | null;
  symptoms: string | null;
  causes: string | null;
  organicTreatment: string | null;
  chemicalTreatment: string | null;
  prevention: string | null;
  farmingAdvice: string | null;
  language: string;
  createdAt: string;
}

export interface MarketPrice {
  id: number;
  cropId: number;
  cropSlug: string;
  cropName: string;
  cropNameKn: string;
  cropNameHi: string;
  mandiName: string;
  location: string;
  district: string;
  state: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  priceUnit: string;
  sourceType: 'sample' | 'live' | 'delayed' | 'admin';
  priceDate: string;
  updatedAt: string;
}

export interface Scheme {
  id: number;
  slug: string;
  name: string;
  nameKn: string | null;
  nameHi: string | null;
  scope: 'central' | 'karnataka';
  description: string;
  eligibility: string;
  benefits: string;
  requiredDocuments: string;
  applicationProcedure: string;
  officialUrl: string;
  lastVerifiedDate: string;
  isPublished: boolean;
}

export interface Article {
  id: number;
  title: string;
  cropSlug: string;
  category: string;
  summary: string;
  content: string;
  createdAt: string;
}

export interface ProfitCalculation {
  id: number;
  cropId: number;
  cropSlug: string;
  cropName: string;
  landArea: number;
  areaUnit: 'acre' | 'hectare';
  seedCost: number;
  fertilizerCost: number;
  pesticideCost: number;
  labourCost: number;
  irrigationCost: number;
  otherCost: number;
  expectedYield: number;
  marketPrice: number;
  totalInvestment: number;
  expectedRevenue: number;
  netProfit: number;
  roi: number;
  notes: string | null;
  createdAt: string;
}

export interface ServiceCategory {
  id: number;
  slug: string;
  nameEn: string;
  nameKn: string;
  nameHi: string;
  iconName: string;
}

export interface ServiceListing {
  id: number;
  providerId?: number;
  businessName?: string;
  verificationStatus?: string;
  categoryId: number;
  categorySlug: string;
  categoryName: string;
  serviceName: string;
  description: string;
  address: string;
  district: string;
  contactNumber: string;
  latitude: number;
  longitude: number;
  availableProducts: string | null;
  pricingInfo: string | null;
  workingHours: string | null;
  imageUrl: string | null;
  isAvailable: boolean;
  approvalStatus?: string;
  avgRating?: number;
  reviewCount?: number;
  distanceKm?: number | null;
  isLocalDistrict?: boolean;
}

export interface ServiceEnquiry {
  id: number;
  listingId: number;
  serviceName: string;
  farmerName?: string;
  farmerPhone?: string | null;
  message: string;
  providerResponse: string | null;
  status: 'open' | 'answered' | 'accepted' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface WeatherData {
  location: string;
  latitude: number;
  longitude: number;
  source: string;
  current: {
    temperature: number;
    humidity: number;
    rainProbability: number;
    windSpeed: number;
    condition: string;
    precipitationMm: number;
  };
  forecast: Array<{
    date: string;
    condition: string;
    tempMax: number;
    tempMin: number;
    rainProbability: number;
    windSpeedMax: number;
  }>;
  advisory: {
    headline: string;
    recommendations: string[];
  };
  fetchedAt: string;
}

export interface NotificationItem {
  id: number;
  targetRole: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface FarmerStory {
  id: number;
  authorName: string;
  location: string;
  cropSlug: string;
  quote: string;
  imageUrl: string | null;
  isSample: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DiseaseReferencePhoto {
  imageUrl: string;
  caption: string;
}

export interface DiseaseReferenceEntry {
  diseaseSlug: string;
  cropSlug: string;
  diseaseName: string;
  visualCue: string;
  photos: DiseaseReferencePhoto[];
  updatedAt: string;
}

export interface AiQuickFaq {
  id: string;
  cropSlug: 'general' | 'rice' | 'tomato' | 'maize' | 'cotton' | 'ragi' | 'sugarcane';
  language: Language;
  question: string;
  keywords: string[];
  answer: string;
  followUps: string[];
  isActive: boolean;
  updatedAt: string;
}

