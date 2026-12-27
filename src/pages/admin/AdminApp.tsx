import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Store,
  Sprout,
  Cpu,
  TrendingUp,
  Landmark,
  Bell,
  ScrollText,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ArrowRight,
  Pencil,
  Trash2,
  Plus,
  Upload,
  ImageOff,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import { BrandMark } from '../../components/common/BrandMark.tsx';
import { CropVisual } from '../../components/common/CropVisual.tsx';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher.tsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useTheme } from '../../contexts/ThemeContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type {
  Crop,
  CropDisease,
  FarmerStory,
  MarketPrice,
  PublicPageSettings,
  Scheme,
} from '../../types/dartimitr.ts';
import { compressImageToDataUrl, extractDirectImageUrl, formatCurrency, formatDate } from '../../utils/format.ts';
import { FarmerApp } from '../farmer/FarmerApp.tsx';
import { ProviderApp } from '../provider/ProviderApp.tsx';
import { AiKnowledgePanel } from './AiKnowledgePanel.tsx';

type AdminTab =
  | 'overview'
  | 'users'
  | 'providers'
  | 'crops'
  | 'ai'
  | 'markets'
  | 'schemes'
  | 'notifications'
  | 'logs';

interface AnalyticsData {
  kpis: {
    totalUsers: number;
    totalFarmers: number;
    totalProviders: number;
    totalCropScans: number;
    totalDiagnoses: number;
    totalSchemes: number;
    activeListings: number;
    pendingListings: number;
    pendingProviders: number;
    totalPlatformActivity: number;
  };
  charts: {
    monthlyRegistrations: Array<{ month: string; farmers: number; providers: number; total: number }>;
    dailyScans: Array<{ date: string; scans: number }>;
    mostScannedCrops: Array<{ crop: string; count: number }>;
    commonDiseases: Array<{ disease: string; count: number }>;
    marketPriceActivity: Array<{ date: string; count: number }>;
  };
  aiModel: {
    modelVersion: string;
    deploymentStatus: string;
    supportedCropClasses: number;
    supportedDiseaseClasses: number;
    totalPredictions: number;
    completedPredictions: number;
    lowConfidencePredictions: number;
    failedPredictions: number;
  };
}

interface AdminUserRow {
  id: number;
  email: string;
  fullName: string;
  district: string;
  status: string;
  role: string | null;
  createdAt: string;
}

interface AdminProviderRow {
  id: number;
  businessName: string;
  district: string;
  phone: string;
  email: string;
  verificationStatus: string;
  profileViews: number;
}

interface AdminListingRow {
  id: number;
  serviceName: string;
  businessName: string;
  categoryName: string;
  district: string;
  contactNumber?: string;
  pricingInfo?: string;
  isAvailable?: boolean;
  approvalStatus: string;
}

const EMPTY_SCHEME = {
  slug: '',
  name: '',
  scope: 'central' as 'central' | 'karnataka',
  description: '',
  eligibility: '',
  benefits: '',
  requiredDocuments: '',
  applicationProcedure: '',
  officialUrl: 'https://',
  lastVerifiedDate: '2026-12-23',
  isPublished: true,
};

const EMPTY_STORY = {
  authorName: '',
  location: '',
  cropSlug: 'general',
  quote: '',
  imageUrl: '',
  isSample: false,
  isPublished: true,
};

const EMPTY_DISEASE = {
  cropId: 0,
  slug: '',
  name: '',
  isHealthy: false,
  severity: 'moderate' as 'none' | 'low' | 'moderate' | 'high',
  symptoms: '',
  causes: '',
  organicTreatment: '',
  chemicalTreatment: '',
  prevention: '',
  farmingAdvice: 'Monitor affected field sections daily.',
  isActive: true,
};

const EMPTY_CROP_FORM = {
  slug: '',
  nameEn: '',
  nameKn: '',
  nameHi: '',
  scientificName: '',
  idealSeason: 'Kharif / Rabi',
  soilType: 'Well-drained loamy soil',
  waterRequirement: 'Moderate irrigation',
  temperatureRange: '20–32°C',
  harvestDays: '90–120 days',
  imageUrl: '',
  description: '',
  growingGuide: '',
  isActive: true,
};

export function AdminApp() {
  const { appUser, logout } = useAuth();
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const { showToast } = useToast();
  const [adminAvatarFailed, setAdminAvatarFailed] = useState(false);

  // Strictly 3 dashboards only: Admin, Farmer, Service Provider (no separate Public Page dashboard)
  const [activeView, setActiveView] = useState<'admin' | 'farmer' | 'provider'>('admin');
  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [publicSettings, setPublicSettings] = useState<PublicPageSettings>({
    publicAccessEnabled: true,
    showCrops: true,
    showAiScan: true,
    showMarketPrices: true,
    showWeather: true,
    showServices: true,
    showSchemes: true,
    allowPublicRegistration: true,
    announcement: '',
    supportPhone: '1800-180-1551',
    supportEmail: 'support@dartimitr.gov.in',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [providers, setProviders] = useState<AdminProviderRow[]>([]);
  const [listings, setListings] = useState<AdminListingRow[]>([]);
  const [listingStatusFilter, setListingStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [crops, setCrops] = useState<Crop[]>([]);
  const [diseases, setDiseases] = useState<CropDisease[]>([]);
  const [scans, setScans] = useState<Array<Record<string, unknown>>>([]);
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [stories, setStories] = useState<FarmerStory[]>([]);
  const [logs, setLogs] = useState<Array<{ id: number; adminEmail: string; action: string; details: string; createdAt: string }>>([]);

  // Crop add/edit state
  const [cropEditorOpen, setCropEditorOpen] = useState(false);
  const [editingCropId, setEditingCropId] = useState<number | null>(null);
  const [cropForm, setCropForm] = useState(EMPTY_CROP_FORM);
  const [cropImageError, setCropImageError] = useState(false);
  const [savingCrop, setSavingCrop] = useState(false);
  const [uploadingCropImage, setUploadingCropImage] = useState(false);
  const [confirmDeleteCropId, setConfirmDeleteCropId] = useState<number | null>(null);
  const [deletingCropId, setDeletingCropId] = useState<number | null>(null);

  // Disease add/edit state
  const [diseaseForm, setDiseaseForm] = useState(EMPTY_DISEASE);
  const [editingDiseaseId, setEditingDiseaseId] = useState<number | null>(null);

  // Market Price add/edit state
  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [syncingPrices, setSyncingPrices] = useState(false);
  const [priceForm, setPriceForm] = useState({
    cropId: 0,
    mandiName: '',
    location: '',
    district: 'Bengaluru Rural',
    minPrice: '2000',
    maxPrice: '2500',
    modalPrice: '2250',
    sourceType: 'admin' as 'sample' | 'live' | 'delayed' | 'admin',
    priceDate: '2026-12-23',
  });

  // Scheme add/edit state
  const [editingSchemeId, setEditingSchemeId] = useState<number | null>(null);
  const [schemeForm, setSchemeForm] = useState(EMPTY_SCHEME);

  // Story add/edit state
  const [editingStoryId, setEditingStoryId] = useState<number | null>(null);
  const [storyForm, setStoryForm] = useState(EMPTY_STORY);

  // Broadcast Notification form
  const [notifForm, setNotifForm] = useState({
    targetRole: 'all',
    title: '',
    message: '',
    type: 'info',
  });

  const loadAll = useCallback(async () => {
    const [anRes, uRes, pRes, lRes, cdRes, aiRes, mRes, sRes, stRes, logRes, pubRes] =
      await Promise.all([
        authFetch('/api/admin/analytics'),
        authFetch(`/api/admin/users?role=${roleFilter}`),
        authFetch('/api/admin/providers'),
        authFetch('/api/admin/listings'),
        authFetch('/api/admin/crops-diseases'),
        authFetch('/api/admin/ai-scans'),
        fetch('/api/public/market-prices', { cache: 'no-store' }),
        authFetch('/api/admin/schemes'),
        authFetch('/api/admin/stories'),
        authFetch('/api/admin/logs'),
        authFetch('/api/admin/public-settings'),
      ]);
    if (anRes.ok) setAnalytics((await anRes.json()) as AnalyticsData);
    if (uRes.ok) setUsers(((await uRes.json()) as { users: AdminUserRow[] }).users);
    if (pRes.ok) setProviders(((await pRes.json()) as { providers: AdminProviderRow[] }).providers);
    if (lRes.ok) setListings(((await lRes.json()) as { listings: AdminListingRow[] }).listings);
    if (cdRes.ok) {
      const cd = (await cdRes.json()) as { crops: Crop[]; diseases: CropDisease[] };
      setCrops(cd.crops);
      setDiseases(cd.diseases);
      if (cd.crops.length > 0) {
        const firstCropId = cd.crops[0].id;
        setPriceForm((prev) =>
          cd.crops.some((c) => c.id === prev.cropId) ? prev : { ...prev, cropId: firstCropId },
        );
        setDiseaseForm((prev) =>
          cd.crops.some((c) => c.id === prev.cropId) ? prev : { ...prev, cropId: firstCropId },
        );
      } else {
        setPriceForm((prev) => ({ ...prev, cropId: 0 }));
        setDiseaseForm((prev) => ({ ...prev, cropId: 0 }));
      }
    }
    if (aiRes.ok) setScans(((await aiRes.json()) as { scans: Array<Record<string, unknown>> }).scans);
    if (mRes.ok) setPrices(((await mRes.json()) as { prices: MarketPrice[] }).prices);
    if (sRes.ok) setSchemes(((await sRes.json()) as { schemes: Scheme[] }).schemes);
    if (stRes.ok) setStories(((await stRes.json()) as { stories: FarmerStory[] }).stories);
    if (logRes.ok) {
      setLogs(
        ((await logRes.json()) as {
          logs: Array<{ id: number; adminEmail: string; action: string; details: string; createdAt: string }>;
        }).logs,
      );
    }
    if (pubRes.ok) {
      setPublicSettings(((await pubRes.json()) as { settings: PublicPageSettings }).settings);
    }
  }, [roleFilter]);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const toggleUserStatus = async (id: number, current: string) => {
    const next = current === 'active' ? 'suspended' : 'active';
    const res = await authFetch(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      showToast(`User marked ${next}.`, 'success');
      await loadAll();
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(data.error || 'Action failed.', 'error');
    }
  };

  const verifyProvider = async (id: number, status: 'verified' | 'rejected' | 'pending') => {
    try {
      const res = await authFetch(`/api/admin/providers/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update provider status.');
      showToast(
        status === 'verified'
          ? 'Provider approved.'
          : status === 'rejected'
            ? 'Provider rejected.'
            : 'Provider unapproved (moved to pending).',
        status === 'pending' ? 'info' : 'success',
      );
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update provider.', 'error');
    }
  };

  const moderateListing = async (id: number, status: 'approved' | 'rejected' | 'pending') => {
    try {
      const res = await authFetch(`/api/admin/listings/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update listing status.');
      showToast(
        status === 'approved'
          ? 'Service approved and published to Nearby Services.'
          : status === 'rejected'
            ? 'Service rejected and hidden from Nearby Services.'
            : 'Service unapproved and hidden from Nearby Services.',
        status === 'pending' ? 'info' : 'success',
      );
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update service.', 'error');
    }
  };

  const deleteListing = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/listings/${id}`, { method: 'DELETE' });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not delete listing.');
      showToast('Listing removed.', 'info');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete listing.', 'error');
    }
  };

  const openAddCrop = () => {
    setEditingCropId(null);
    setCropForm({ ...EMPTY_CROP_FORM });
    setCropImageError(false);
    setCropEditorOpen(true);
  };

  const openEditCrop = (c: Crop) => {
    setEditingCropId(c.id);
    setCropForm({
      slug: c.slug || '',
      nameEn: c.nameEn || '',
      nameKn: c.nameKn || '',
      nameHi: c.nameHi || '',
      scientificName: c.scientificName || '',
      idealSeason: c.idealSeason || '',
      soilType: c.soilType || '',
      waterRequirement: c.waterRequirement || '',
      temperatureRange: c.temperatureRange || '',
      harvestDays: c.harvestDays || '',
      imageUrl: extractDirectImageUrl(c.imageUrl || ''),
      description: c.description || '',
      growingGuide: c.growingGuide || '',
      isActive: c.isActive !== false,
    });
    setCropImageError(false);
    setCropEditorOpen(true);
  };

  const handleCropImageUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingCropImage(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 960);
      setCropForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      setCropImageError(false);
      showToast('Crop photo ready. Click Save Crop to publish everywhere.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load image file.', 'error');
    } finally {
      setUploadingCropImage(false);
    }
  };

  const handleSaveCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cropForm.nameEn.trim().length < 2) {
      showToast('Please enter the crop name in English.', 'error');
      return;
    }
    setSavingCrop(true);
    try {
      const isEdit = Boolean(editingCropId);
      const url = isEdit ? `/api/admin/crops/${editingCropId}` : '/api/admin/crops';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        body: JSON.stringify({
          slug: cropForm.slug.trim(),
          nameEn: cropForm.nameEn.trim(),
          nameKn: cropForm.nameKn.trim(),
          nameHi: cropForm.nameHi.trim(),
          scientificName: cropForm.scientificName.trim(),
          description: cropForm.description.trim(),
          idealSeason: cropForm.idealSeason.trim(),
          soilType: cropForm.soilType.trim(),
          waterRequirement: cropForm.waterRequirement.trim(),
          temperatureRange: cropForm.temperatureRange.trim(),
          harvestDays: cropForm.harvestDays.trim(),
          growingGuide: cropForm.growingGuide.trim(),
          imageUrl: cropForm.imageUrl.trim(),
          isActive: cropForm.isActive,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        showToast(
          isEdit
            ? `Updated "${cropForm.nameEn.trim()}" on Public Page & Farmer Dashboard.`
            : `Added "${cropForm.nameEn.trim()}" to Public Page & Farmer Dashboard.`,
          'success',
        );
        setCropEditorOpen(false);
        setEditingCropId(null);
        setCropForm({ ...EMPTY_CROP_FORM });
        setCropImageError(false);
        await loadAll();
      } else {
        showToast(data.error || 'Could not save crop.', 'error');
      }
    } catch {
      showToast('Network error while saving crop. Please try again.', 'error');
    } finally {
      setSavingCrop(false);
    }
  };

  const handleDeleteCrop = async (crop: Crop) => {
    setDeletingCropId(crop.id);
    try {
      const res = await authFetch(`/api/admin/crops/${crop.id}`, { method: 'DELETE' });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(data.error || `Could not delete "${crop.nameEn}".`, 'error');
        return;
      }
      showToast(`Deleted "${crop.nameEn}" from Crops Catalogue.`, 'info');
      if (editingCropId === crop.id) {
        setCropEditorOpen(false);
        setEditingCropId(null);
        setCropForm({ ...EMPTY_CROP_FORM });
      }
      setConfirmDeleteCropId(null);
      await loadAll();
    } catch {
      showToast('Network error while deleting crop. Please try again.', 'error');
    } finally {
      setDeletingCropId(null);
    }
  };

  const handleSaveDisease = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingDiseaseId ? `/api/admin/diseases/${editingDiseaseId}` : '/api/admin/diseases';
    const method = editingDiseaseId ? 'PUT' : 'POST';
    const res = await authFetch(url, { method, body: JSON.stringify(diseaseForm) });
    if (res.ok) {
      showToast(editingDiseaseId ? 'Disease updated.' : 'Disease added.', 'success');
      setEditingDiseaseId(null);
      setDiseaseForm({ ...EMPTY_DISEASE, cropId: crops[0]?.id ?? 1 });
      await loadAll();
    } else {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(d.error || 'Invalid disease details.', 'error');
    }
  };

  const handleDeleteDisease = async (id: number) => {
    const res = await authFetch(`/api/admin/diseases/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Disease deleted.', 'info');
      await loadAll();
    }
  };

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCropId =
      crops.some((c) => c.id === Number(priceForm.cropId))
        ? Number(priceForm.cropId)
        : crops[0]?.id ?? 0;
    if (!resolvedCropId) {
      showToast('Please add or select a valid crop first.', 'error');
      return;
    }
    const payload = {
      cropId: resolvedCropId,
      mandiName: priceForm.mandiName,
      location: priceForm.location || priceForm.district,
      district: priceForm.district,
      minPrice: Math.round(Number(priceForm.minPrice)),
      maxPrice: Math.round(Number(priceForm.maxPrice)),
      modalPrice: Math.round(Number(priceForm.modalPrice)),
      sourceType: priceForm.sourceType,
      priceDate: priceForm.priceDate,
    };
    const res = await authFetch(
      editingPriceId ? `/api/admin/market-prices/${editingPriceId}` : '/api/admin/market-prices',
      { method: editingPriceId ? 'PUT' : 'POST', body: JSON.stringify(payload) },
    );
    if (res.ok) {
      showToast(editingPriceId ? 'Market price updated.' : 'Market price added.', 'success');
      setEditingPriceId(null);
      setPriceForm((prev) => ({ ...prev, cropId: resolvedCropId, mandiName: '', location: '' }));
      await loadAll();
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(data.error || 'Invalid market price fields.', 'error');
    }
  };

  const handleDeletePrice = async (id: number) => {
    const res = await authFetch(`/api/admin/market-prices/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Market price removed.', 'info');
      await loadAll();
    }
  };

  const handleSyncLivePrices = async () => {
    setSyncingPrices(true);
    try {
      const res = await authFetch('/api/admin/market-prices/sync-live', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || 'Could not sync live market prices.', 'info');
        return;
      }
      showToast(data.message || 'Live AGMARKNET mandi prices synced.', 'success');
      await loadAll();
    } catch {
      showToast('Unable to reach live price sync service right now.', 'error');
    } finally {
      setSyncingPrices(false);
    }
  };

  const handleSaveScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch(
      editingSchemeId ? `/api/admin/schemes/${editingSchemeId}` : '/api/admin/schemes',
      { method: editingSchemeId ? 'PUT' : 'POST', body: JSON.stringify(schemeForm) },
    );
    if (res.ok) {
      showToast(editingSchemeId ? 'Scheme updated.' : 'Scheme added.', 'success');
      setEditingSchemeId(null);
      setSchemeForm(EMPTY_SCHEME);
      await loadAll();
    } else {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(d.error || 'Could not save scheme.', 'error');
    }
  };

  const handleDeleteScheme = async (id: number) => {
    const res = await authFetch(`/api/admin/schemes/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Scheme deleted.', 'info');
      await loadAll();
    }
  };

  const toggleSchemePublish = async (id: number, isPublished: boolean) => {
    const res = await authFetch(`/api/admin/schemes/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished: !isPublished }),
    });
    if (res.ok) {
      showToast(!isPublished ? 'Scheme published.' : 'Scheme unpublished.', 'info');
      await loadAll();
    }
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch(
      editingStoryId ? `/api/admin/stories/${editingStoryId}` : '/api/admin/stories',
      { method: editingStoryId ? 'PUT' : 'POST', body: JSON.stringify(storyForm) },
    );
    if (res.ok) {
      showToast(editingStoryId ? 'Story updated.' : 'Farmer story published.', 'success');
      setEditingStoryId(null);
      setStoryForm(EMPTY_STORY);
      await loadAll();
    } else {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(d.error || 'Could not save story.', 'error');
    }
  };

  const handleDeleteStory = async (id: number) => {
    const res = await authFetch(`/api/admin/stories/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Story deleted.', 'info');
      await loadAll();
    }
  };

  const handleSavePublicBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await authFetch('/api/admin/public-settings', {
        method: 'PUT',
        body: JSON.stringify(publicSettings),
      });
      if (!res.ok) throw new Error();
      setPublicSettings(((await res.json()) as { settings: PublicPageSettings }).settings);
      showToast('Banner & support info saved.', 'success');
    } catch {
      showToast('Could not save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(notifForm),
    });
    if (res.ok) {
      showToast('Notification broadcast sent.', 'success');
      setNotifForm({ targetRole: 'all', title: '', message: '', type: 'info' });
      await loadAll();
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Analytics Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'Users & Roles', icon: <Users className="w-4 h-4" /> },
    { id: 'providers', label: 'Providers & Listings', icon: <Store className="w-4 h-4" /> },
    { id: 'crops', label: 'Crops & Diseases', icon: <Sprout className="w-4 h-4" /> },
    { id: 'ai', label: 'AI Model & Scans', icon: <Cpu className="w-4 h-4" /> },
    { id: 'markets', label: 'Market Prices', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'schemes', label: 'Govt Schemes', icon: <Landmark className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications & Stories', icon: <Bell className="w-4 h-4" /> },
    { id: 'logs', label: 'Audit Logs', icon: <ScrollText className="w-4 h-4" /> },
  ];

  // Strictly the 3 Role Dashboards ONLY
  const dashboardSwitchers: Array<{
    id: 'admin' | 'farmer' | 'provider';
    label: string;
    shortLabel: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'admin',
      label: t('adminDashboard'),
      shortLabel: 'Admin',
      description: 'Analytics, users, approvals, AI scans & content editing.',
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'farmer',
      label: t('farmerDashboard'),
      shortLabel: 'Farmer',
      description: 'Crop scan, farms, weather, mandi prices, schemes & AI chat.',
      icon: <Sprout className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'provider',
      label: t('providerDashboard'),
      shortLabel: 'Provider',
      description: 'Manage agri listings, pricing, reviews & farmer enquiries.',
      icon: <Store className="w-4 h-4 shrink-0" />,
    },
  ];

  if (activeView !== 'admin') {
    return (
      <div className="h-screen flex flex-col bg-dm-bg overflow-hidden">
        <div className="h-12 shrink-0 bg-dm-dark text-white px-3 sm:px-6 flex items-center justify-between gap-3 border-b border-[#0F462A] z-50">
          <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm">
            <ShieldCheck className="w-4 h-4 text-[#EAF6EE] shrink-0" aria-hidden="true" />
            <span className="font-semibold truncate">
              {t('adminViewLabel')}{' '}
              {activeView === 'farmer' ? t('farmerDashboard') : t('providerDashboard')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {dashboardSwitchers.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveView(d.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === d.id
                    ? 'bg-dm-surface text-dm-accent'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {d.icon}
                <span className="hidden sm:inline">{d.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto relative">
          {activeView === 'farmer' ? <FarmerApp /> : <ProviderApp />}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dm-bg flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-dm-surface border-r border-dm-border flex-col shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-dm-border flex items-center shrink-0">
          <BrandMark compact />
        </div>
        <div className="px-4 py-3 border-b border-dm-border space-y-2 shrink-0">
          <p className="text-xs font-semibold text-dm-accent">Switch Dashboard</p>
          <div className="space-y-1">
            {dashboardSwitchers.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveView(d.id)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeView === d.id
                    ? 'bg-dm-dark text-white'
                    : 'bg-dm-bg text-dm-ink hover:bg-dm-light hover:text-dm-accent'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {d.icon}
                  <span className="truncate">{d.shortLabel} Dashboard</span>
                </span>
                {activeView !== d.id && <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-70" />}
              </button>
            ))}
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-dm-light text-dm-accent font-semibold'
                  : 'text-dm-muted hover:bg-dm-bg hover:text-dm-ink'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}

          <div className="pt-2 mt-2 border-t border-dm-border space-y-1.5">
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-dm-bg">
              <img
                src={
                  appUser?.avatarUrl && !adminAvatarFailed
                    ? appUser.avatarUrl
                    : '/assets/aistudio/image_51381270.png'
                }
                alt="Admin logo"
                referrerPolicy="no-referrer"
                onError={() => setAdminAvatarFailed(true)}
                className="w-8 h-8 rounded-full bg-white border border-dm-border object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-dm-ink truncate">
                  {appUser?.fullName || 'Admin'}
                </p>
                <p className="text-[11px] text-dm-muted truncate">
                  {appUser?.email || 'Administrator'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-dm-danger-text hover:bg-dm-danger-bg cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/40 flex">
          <div className="w-64 bg-dm-surface h-full flex flex-col">
            <div className="h-16 px-4 border-b border-dm-border flex items-center justify-between">
              <BrandMark compact />
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-2 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-3 py-3 border-b border-dm-border space-y-1.5">
              <p className="text-xs font-semibold text-dm-accent px-1">Switch Dashboard</p>
              {dashboardSwitchers.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setActiveView(d.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold ${
                    activeView === d.id ? 'bg-dm-dark text-white' : 'bg-dm-bg text-dm-ink'
                  }`}
                >
                  {d.icon}
                  <span>{d.shortLabel} Dashboard</span>
                </button>
              ))}
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium ${
                    tab === item.id ? 'bg-dm-light text-dm-accent font-semibold' : 'text-dm-muted'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}

              <div className="pt-2 mt-2 border-t border-dm-border space-y-1.5">
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-dm-bg">
                  <img
                    src={
                      appUser?.avatarUrl && !adminAvatarFailed
                        ? appUser.avatarUrl
                        : '/assets/aistudio/image_51381270.png'
                    }
                    alt="Admin logo"
                    referrerPolicy="no-referrer"
                    onError={() => setAdminAvatarFailed(true)}
                    className="w-8 h-8 rounded-full bg-white border border-dm-border object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-dm-ink truncate">
                      {appUser?.fullName || 'Admin'}
                    </p>
                    <p className="text-[11px] text-dm-muted truncate">
                      {appUser?.email || 'Administrator'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-dm-danger-text hover:bg-dm-danger-bg cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>
            </nav>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-dm-surface border-b border-dm-border px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-dm-muted cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm text-dm-muted truncate">
              Admin / <strong className="text-dm-ink">{navItems.find((n) => n.id === tab)?.label}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <section className="space-y-3">
              <h2 className="font-bold text-sm text-dm-ink">Access All 3 Role Dashboards</h2>
              <div className="grid sm:grid-cols-3 gap-4">
                {dashboardSwitchers.map((d) => {
                  const isCurrent = d.id === activeView;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setActiveView(d.id)}
                      className={`text-left p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-3 cursor-pointer ${
                        isCurrent
                          ? 'bg-dm-dark text-white border-dm-accent'
                          : 'bg-dm-surface text-dm-ink border-dm-border hover:border-dm-accent-soft hover:bg-dm-light/60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isCurrent ? 'bg-white/15 text-white' : 'bg-dm-light text-dm-accent'
                          }`}
                        >
                          {d.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm">{d.label}</p>
                          <p className={`text-xs mt-0.5 leading-relaxed ${isCurrent ? 'text-white/85' : 'text-dm-muted'}`}>
                            {d.description}
                          </p>
                        </div>
                      </div>
                      <span className={`text-xs font-semibold inline-flex items-center gap-1 ${isCurrent ? 'text-[#EAF6EE]' : 'text-dm-accent-soft'}`}>
                        {isCurrent ? 'Currently Active' : `Open ${d.shortLabel} Dashboard`}
                        {!isCurrent && <ArrowRight className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'overview' && analytics && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Users', value: analytics.kpis.totalUsers },
                  { label: 'Registered Farmers', value: analytics.kpis.totalFarmers },
                  { label: 'Service Providers', value: analytics.kpis.totalProviders },
                  { label: 'Total Crop Scans', value: analytics.kpis.totalCropScans },
                  { label: 'Completed Diagnoses', value: analytics.kpis.totalDiagnoses },
                  { label: 'Published Schemes', value: analytics.kpis.totalSchemes },
                  { label: 'Active Listings', value: analytics.kpis.activeListings },
                  { label: 'Farmer Stories', value: stories.length },
                ].map((k) => (
                  <div key={k.label} className="bg-dm-surface border border-dm-border rounded-2xl p-5">
                    <p className="text-xs text-dm-muted">{k.label}</p>
                    <p className="text-3xl font-mono font-bold tabular-nums text-dm-ink mt-1.5">
                      {k.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-5">
                <div className="bg-dm-surface border border-dm-border rounded-2xl p-5">
                  <h2 className="font-bold text-sm text-dm-ink mb-3">Monthly Registrations</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.charts.monthlyRegistrations}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2C3428' : '#E5EDE7'} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} />
                        <Tooltip />
                        <Bar dataKey="farmers" name="Farmers" fill={isDark ? '#E2B664' : '#218C52'} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="providers" name="Providers" fill={isDark ? '#5A8E6C' : '#145C38'} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-dm-surface border border-dm-border dm-card-edge rounded-2xl p-5">
                  <h2 className="font-bold text-sm text-dm-ink mb-3">Market Price Activity</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics.charts.marketPriceActivity}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2C3428' : '#E5EDE7'} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="count" stroke={isDark ? '#E2B664' : '#218C52'} strokeWidth={2.5} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-dm-border flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-base text-dm-ink">User &amp; Role Management</h2>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-3 py-1.5 border border-dm-border rounded-lg text-xs bg-dm-surface"
                >
                  <option value="all">All Roles</option>
                  <option value="farmer">Farmer</option>
                  <option value="provider">Service Provider</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-dm-bg text-xs text-dm-muted">
                    <tr>
                      <th className="text-left px-4 py-2.5">Name / Email</th>
                      <th className="text-left px-4 py-2.5">Role</th>
                      <th className="text-left px-4 py-2.5">District</th>
                      <th className="text-left px-4 py-2.5">Status</th>
                      <th className="text-right px-4 py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dm-border">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-dm-ink">{u.fullName}</p>
                          <p className="text-xs text-dm-muted">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 capitalize font-medium text-dm-accent">
                          {u.role || 'farmer'}
                        </td>
                        <td className="px-4 py-3 text-dm-muted">{u.district}</td>
                        <td className="px-4 py-3 capitalize text-xs font-semibold">
                          <span className={u.status === 'active' ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
                            {u.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id, u.status)}
                            className="text-xs font-semibold text-dm-accent hover:underline cursor-pointer"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PROVIDERS & LISTINGS */}
          {tab === 'providers' && (() => {
            const pendingListingsCount = listings.filter((l) => l.approvalStatus === 'pending').length;
            const approvedListingsCount = listings.filter((l) => l.approvalStatus === 'approved').length;
            const rejectedListingsCount = listings.filter((l) => l.approvalStatus === 'rejected').length;

            const statusOrder: Record<string, number> = { pending: 0, rejected: 1, approved: 2 };
            const visibleListings = [...listings]
              .filter((l) => listingStatusFilter === 'all' || l.approvalStatus === listingStatusFilter)
              .sort((a, b) => (statusOrder[a.approvalStatus] ?? 3) - (statusOrder[b.approvalStatus] ?? 3));

            const sortedProviders = [...providers].sort((a, b) => {
              const pOrder: Record<string, number> = { pending: 0, rejected: 1, verified: 2 };
              return (pOrder[a.verificationStatus] ?? 3) - (pOrder[b.verificationStatus] ?? 3);
            });

            return (
              <div className="space-y-6">
                <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-dm-border flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-bold text-base text-dm-ink">
                      Provider Verification Queue ({providers.length})
                    </h2>
                    <span className="text-xs text-dm-muted">
                      {providers.filter((p) => p.verificationStatus === 'pending').length} pending ·{' '}
                      {providers.filter((p) => p.verificationStatus === 'verified').length} approved ·{' '}
                      {providers.filter((p) => p.verificationStatus === 'rejected').length} rejected
                    </span>
                  </div>
                  {sortedProviders.length === 0 ? (
                    <p className="p-6 text-sm text-dm-muted">No registered service providers yet.</p>
                  ) : (
                    <div className="divide-y divide-dm-border">
                      {sortedProviders.map((p) => (
                        <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                          <div className="min-w-0">
                            <p className="font-semibold text-dm-ink">{p.businessName}</p>
                            <p className="text-xs text-dm-muted">
                              {p.district} · {p.email} ·{' '}
                              <span
                                className={
                                  p.verificationStatus === 'verified'
                                    ? 'text-[#16A34A] font-semibold'
                                    : p.verificationStatus === 'rejected'
                                      ? 'text-[#DC2626] font-semibold'
                                      : 'text-[#D97706] font-semibold'
                                }
                              >
                                {p.verificationStatus === 'verified'
                                  ? 'Approved'
                                  : p.verificationStatus === 'rejected'
                                    ? 'Rejected'
                                    : 'Pending Approval'}
                              </span>
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {p.verificationStatus === 'verified' ? (
                              <>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#16A34A]">
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                  Approved
                                </span>
                                <button
                                  type="button"
                                  onClick={() => verifyProvider(p.id, 'pending')}
                                  className="px-3 py-1.5 text-xs font-semibold border border-dm-border bg-dm-bg text-dm-ink hover:bg-dm-light rounded-lg cursor-pointer"
                                >
                                  Unapprove
                                </button>
                              </>
                            ) : p.verificationStatus === 'rejected' ? (
                              <>
                                <span className="px-2.5 py-1.5 text-xs font-semibold text-dm-danger-text">
                                  Rejected
                                </span>
                                <button
                                  type="button"
                                  onClick={() => verifyProvider(p.id, 'verified')}
                                  className="px-3 py-1.5 text-xs font-semibold bg-dm-primary hover:bg-dm-dark text-white rounded-lg cursor-pointer"
                                >
                                  Approve
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => verifyProvider(p.id, 'verified')}
                                  className="px-3 py-1.5 text-xs font-semibold bg-dm-primary hover:bg-dm-dark text-white rounded-lg cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => verifyProvider(p.id, 'rejected')}
                                  className="px-3 py-1.5 text-xs font-semibold border border-dm-danger-border text-dm-danger-text hover:bg-dm-danger-bg rounded-lg cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-dm-border flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-base text-dm-ink">
                        Service Listings Moderation ({listings.length})
                      </h2>
                      <p className="text-xs text-dm-muted mt-0.5">
                        Only Approved services appear on the Farmer Nearby Services page.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `All (${listings.length})` },
                          { id: 'pending', label: `Pending (${pendingListingsCount})` },
                          { id: 'approved', label: `Approved (${approvedListingsCount})` },
                          { id: 'rejected', label: `Rejected (${rejectedListingsCount})` },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setListingStatusFilter(f.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            listingStatusFilter === f.id
                              ? 'bg-dm-primary text-white'
                              : 'bg-dm-bg text-dm-muted hover:text-dm-ink border border-dm-border'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {visibleListings.length === 0 ? (
                    <p className="p-6 text-sm text-dm-muted">
                      No service listings match this filter.
                    </p>
                  ) : (
                    <div className="divide-y divide-dm-border">
                      {visibleListings.map((l) => (
                        <div key={l.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                          <div className="min-w-0">
                            <p className="font-semibold text-dm-ink">{l.serviceName}</p>
                            <p className="text-xs text-dm-muted">
                              {l.businessName} · {l.categoryName} · {l.district} ·{' '}
                              <span
                                className={
                                  l.approvalStatus === 'approved'
                                    ? 'text-[#16A34A] font-semibold'
                                    : l.approvalStatus === 'rejected'
                                      ? 'text-[#DC2626] font-semibold'
                                      : 'text-[#D97706] font-semibold'
                                }
                              >
                                {l.approvalStatus === 'approved'
                                  ? 'Approved'
                                  : l.approvalStatus === 'rejected'
                                    ? 'Rejected'
                                    : 'Pending Approval'}
                              </span>
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {l.approvalStatus === 'approved' ? (
                              <>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#16A34A]">
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                  Approved
                                </span>
                                <button
                                  type="button"
                                  onClick={() => moderateListing(l.id, 'pending')}
                                  className="px-3 py-1.5 text-xs font-semibold border border-dm-border bg-dm-bg text-dm-ink hover:bg-dm-light rounded-lg cursor-pointer"
                                >
                                  Unapprove
                                </button>
                              </>
                            ) : l.approvalStatus === 'rejected' ? (
                              <>
                                <span className="px-2.5 py-1.5 text-xs font-semibold text-dm-danger-text">
                                  Rejected
                                </span>
                                <button
                                  type="button"
                                  onClick={() => moderateListing(l.id, 'approved')}
                                  className="px-3 py-1.5 text-xs font-semibold bg-dm-primary hover:bg-dm-dark text-white rounded-lg cursor-pointer"
                                >
                                  Approve
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => moderateListing(l.id, 'approved')}
                                  className="px-3 py-1.5 text-xs font-semibold bg-dm-primary hover:bg-dm-dark text-white rounded-lg cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moderateListing(l.id, 'rejected')}
                                  className="px-3 py-1.5 text-xs font-semibold border border-dm-danger-border text-dm-danger-text hover:bg-dm-danger-bg rounded-lg cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteListing(l.id)}
                              className="p-1.5 text-dm-danger-text hover:bg-dm-danger-bg rounded-lg cursor-pointer"
                              aria-label={`Delete ${l.serviceName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* CROPS & DISEASES (ADD + EDIT CONTENT & IMAGE) */}
          {tab === 'crops' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-dm-ink">
                    Crops Catalogue ({crops.length})
                  </h2>
                  <p className="text-xs text-dm-muted mt-0.5">
                    Add or edit crops, content, and images — updates appear immediately on the Public Page and Farmer Dashboard.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCrop}
                  className="min-h-[40px] px-4 bg-dm-dark hover:bg-dm-dark-hover text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Crop</span>
                </button>
              </div>

              {cropEditorOpen && (
                <form
                  onSubmit={handleSaveCrop}
                  className="bg-dm-surface border border-dm-accent-soft rounded-2xl p-5 space-y-4 dm-card-edge"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-base text-dm-accent">
                      {editingCropId
                        ? `Edit Crop Content & Image: ${cropForm.nameEn || 'Crop'}`
                        : 'Add New Crop'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setCropEditorOpen(false);
                        setEditingCropId(null);
                        setCropImageError(false);
                      }}
                      className="text-xs font-medium text-dm-muted hover:text-dm-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid lg:grid-cols-12 gap-4 items-start">
                    {/* Live Image Preview */}
                    <div className="lg:col-span-4 space-y-2">
                      <div className="relative aspect-[16/10] rounded-xl overflow-hidden border border-dm-border bg-dm-bg-subtle">
                        {cropForm.imageUrl.trim() && !cropImageError ? (
                          <img
                            key={cropForm.imageUrl.trim()}
                            src={cropForm.imageUrl.trim()}
                            alt={cropForm.nameEn || 'Crop preview'}
                            referrerPolicy="no-referrer"
                            onError={() => setCropImageError(true)}
                            onLoad={() => setCropImageError(false)}
                            className="w-full h-full object-cover"
                          />
                        ) : cropForm.imageUrl.trim() && cropImageError ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center gap-1.5 text-dm-danger-text bg-dm-danger-bg">
                            <ImageOff className="w-6 h-6" aria-hidden="true" />
                            <p className="text-xs font-semibold">Image URL failed to load</p>
                            <p className="text-[11px] opacity-85">
                              Use a direct image link ending in .jpg/.png/.webp or click Upload Image below.
                            </p>
                          </div>
                        ) : (
                          <CropVisual
                            slug={cropForm.slug || 'custom'}
                            name={cropForm.nameEn || 'Crop preview'}
                            className="w-full h-full"
                          />
                        )}
                      </div>

                      <label className="w-full min-h-[38px] px-3 rounded-xl border border-dm-border bg-dm-bg hover:bg-dm-light text-xs font-semibold text-dm-ink inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-dm-accent" />
                        <span>{uploadingCropImage ? 'Preparing image...' : 'Upload Image'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={uploadingCropImage}
                          onChange={(e) => {
                            handleCropImageUpload(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {cropForm.imageUrl.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setCropForm((prev) => ({ ...prev, imageUrl: '' }));
                            setCropImageError(false);
                          }}
                          className="w-full text-[11px] font-medium text-dm-muted hover:text-dm-danger-text cursor-pointer"
                        >
                          Clear image URL (use default)
                        </button>
                      )}
                    </div>

                    {/* Crop Metadata Fields */}
                    <div className="lg:col-span-8 grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          English Name *
                        </label>
                        <input
                          required
                          value={cropForm.nameEn}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCropForm((prev) => ({
                              ...prev,
                              nameEn: val,
                              slug: editingCropId
                                ? prev.slug
                                : val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60),
                            }));
                          }}
                          placeholder="e.g., Groundnut"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Slug (URL ID) {editingCropId ? '— locked' : '*'}
                        </label>
                        <input
                          required
                          disabled={Boolean(editingCropId)}
                          value={cropForm.slug}
                          onChange={(e) =>
                            setCropForm((prev) => ({
                              ...prev,
                              slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                            }))
                          }
                          placeholder="e.g., groundnut"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface disabled:opacity-65 rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Kannada Name
                        </label>
                        <input
                          value={cropForm.nameKn}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, nameKn: e.target.value }))}
                          placeholder="ಕನ್ನಡ ಹೆಸರು"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Hindi Name
                        </label>
                        <input
                          value={cropForm.nameHi}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, nameHi: e.target.value }))}
                          placeholder="हिन्दी नाम"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Ideal Season
                        </label>
                        <input
                          value={cropForm.idealSeason}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, idealSeason: e.target.value }))}
                          placeholder="e.g., Kharif / Rabi"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Harvest Duration
                        </label>
                        <input
                          value={cropForm.harvestDays}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, harvestDays: e.target.value }))}
                          placeholder="e.g., 90–120 days"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Soil Type
                        </label>
                        <input
                          value={cropForm.soilType}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, soilType: e.target.value }))}
                          placeholder="e.g., Red sandy loam"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Water Requirement
                        </label>
                        <input
                          value={cropForm.waterRequirement}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, waterRequirement: e.target.value }))}
                          placeholder="e.g., Moderate irrigation"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Scientific Name
                        </label>
                        <input
                          value={cropForm.scientificName}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, scientificName: e.target.value }))}
                          placeholder="e.g., Arachis hypogaea"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Temperature Range
                        </label>
                        <input
                          value={cropForm.temperatureRange}
                          onChange={(e) => setCropForm((prev) => ({ ...prev, temperatureRange: e.target.value }))}
                          placeholder="e.g., 20–32°C"
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                          Image URL (or click Upload Image on left)
                        </label>
                        <input
                          value={cropForm.imageUrl}
                          onChange={(e) => {
                            const cleaned = extractDirectImageUrl(e.target.value);
                            setCropForm((prev) => ({ ...prev, imageUrl: cleaned }));
                            setCropImageError(false);
                          }}
                          placeholder="https://example.com/crop.jpg or /src/assets/..."
                          className="w-full min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={cropForm.description}
                        onChange={(e) => setCropForm((prev) => ({ ...prev, description: e.target.value }))}
                        placeholder="Short overview shown on the Farmer Crop Guide"
                        className="w-full p-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-dm-muted mb-1">
                        Growing Guide
                      </label>
                      <textarea
                        rows={2}
                        value={cropForm.growingGuide}
                        onChange={(e) => setCropForm((prev) => ({ ...prev, growingGuide: e.target.value }))}
                        placeholder="Practical sowing, irrigation, and nutrient advice"
                        className="w-full p-3 border border-dm-border bg-dm-surface rounded-xl text-sm text-dm-ink"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-dm-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cropForm.isActive}
                        onChange={(e) => setCropForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                        className="rounded border-dm-border-mid text-dm-accent"
                      />
                      <span>Visible on Public Page &amp; Farmer Dashboard</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCropEditorOpen(false);
                          setEditingCropId(null);
                        }}
                        className="min-h-[40px] px-4 rounded-xl border border-dm-border text-xs font-semibold text-dm-muted hover:text-dm-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingCrop || uploadingCropImage}
                        className="min-h-[40px] px-5 bg-dm-dark hover:bg-dm-dark-hover disabled:opacity-60 text-white text-sm font-semibold rounded-xl cursor-pointer"
                      >
                        {savingCrop ? 'Saving...' : editingCropId ? 'Save Crop Changes' : 'Add Crop'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {crops.map((c) => (
                  <div
                    key={c.id}
                    className="group bg-dm-surface border border-dm-border rounded-2xl overflow-hidden flex flex-col justify-between dm-card-edge"
                  >
                    <div className="relative">
                      <CropVisual
                        slug={c.slug}
                        name={c.nameEn}
                        imageUrl={c.imageUrl}
                        className="aspect-[16/9]"
                      />
                      <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
                        {confirmDeleteCropId === c.id ? (
                          <>
                            <button
                              type="button"
                              disabled={deletingCropId === c.id}
                              onClick={() => handleDeleteCrop(c)}
                              className="px-2 py-1 rounded-md bg-dm-danger-text text-white text-[11px] font-semibold shadow-sm hover:opacity-90 disabled:opacity-60 cursor-pointer"
                            >
                              {deletingCropId === c.id ? '...' : 'Delete'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingCropId === c.id}
                              onClick={() => setConfirmDeleteCropId(null)}
                              className="p-1 rounded-md bg-dm-surface/95 text-dm-ink border border-dm-border shadow-sm hover:bg-dm-bg cursor-pointer"
                              aria-label="Cancel delete"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCropId(c.id)}
                            className="p-1.5 rounded-lg bg-dm-surface/90 text-dm-danger-text border border-dm-border/80 shadow-sm hover:bg-dm-danger-bg transition-colors cursor-pointer"
                            aria-label={`Delete ${c.nameEn}`}
                            title={`Delete ${c.nameEn}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-dm-ink">{c.nameEn}</p>
                          <span
                            className={`text-[11px] font-semibold shrink-0 ${
                              c.isActive ? 'text-dm-accent' : 'text-dm-muted'
                            }`}
                          >
                            {c.isActive ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                        <p className="text-xs text-dm-muted">{c.nameKn} · {c.nameHi}</p>
                        <p className="text-xs text-dm-muted mt-2">{c.idealSeason} · {c.harvestDays}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditCrop(c)}
                        className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-dm-accent hover:underline cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit Content &amp; Image
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveDisease} className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm text-dm-ink flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-dm-accent" />
                  {editingDiseaseId ? 'Edit Disease Entry' : 'Add Disease Class'}
                </h3>
                <div className="grid sm:grid-cols-4 gap-3">
                  <select
                    value={diseaseForm.cropId}
                    onChange={(e) => setDiseaseForm({ ...diseaseForm, cropId: Number(e.target.value) })}
                    className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
                  >
                    {crops.map((c) => (
                      <option key={c.id} value={c.id}>{c.nameEn}</option>
                    ))}
                  </select>
                  <input
                    required
                    disabled={Boolean(editingDiseaseId)}
                    placeholder="slug (e.g., tomato-blight)"
                    value={diseaseForm.slug}
                    onChange={(e) => setDiseaseForm({ ...diseaseForm, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm"
                  />
                  <input
                    required
                    placeholder="Disease Name"
                    value={diseaseForm.name}
                    onChange={(e) => setDiseaseForm({ ...diseaseForm, name: e.target.value })}
                    className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm"
                  />
                  <select
                    value={diseaseForm.severity}
                    onChange={(e) => setDiseaseForm({ ...diseaseForm, severity: e.target.value as 'none' | 'low' | 'moderate' | 'high' })}
                    className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                    <option value="none">None (Healthy)</option>
                  </select>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input required placeholder="Symptoms" value={diseaseForm.symptoms} onChange={(e) => setDiseaseForm({ ...diseaseForm, symptoms: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="Organic Treatment" value={diseaseForm.organicTreatment} onChange={(e) => setDiseaseForm({ ...diseaseForm, organicTreatment: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="Chemical Treatment" value={diseaseForm.chemicalTreatment} onChange={(e) => setDiseaseForm({ ...diseaseForm, chemicalTreatment: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="Prevention" value={diseaseForm.prevention} onChange={(e) => setDiseaseForm({ ...diseaseForm, prevention: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                </div>
                <div className="flex gap-2 justify-end">
                  {editingDiseaseId && (
                    <button type="button" onClick={() => { setEditingDiseaseId(null); setDiseaseForm({ ...EMPTY_DISEASE, cropId: crops[0]?.id ?? 1 }); }} className="px-4 py-2 text-xs font-semibold text-dm-muted cursor-pointer">
                      Cancel
                    </button>
                  )}
                  <button type="submit" className="min-h-[38px] px-4 bg-dm-dark text-white text-xs font-semibold rounded-xl cursor-pointer">
                    {editingDiseaseId ? 'Update Disease' : 'Add Disease'}
                  </button>
                </div>
              </form>

              <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-dm-border font-bold text-base">
                  Disease Catalogue ({diseases.length})
                </div>
                <div className="divide-y divide-dm-border max-h-96 overflow-y-auto">
                  {diseases.map((d) => (
                    <div key={d.id} className="px-5 py-3 text-sm flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-dm-ink">{d.name}</p>
                        <p className="text-xs text-dm-muted truncate max-w-xl">{d.symptoms}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs capitalize text-dm-muted">{d.severity}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDiseaseId(d.id);
                            setDiseaseForm({
                              cropId: d.cropId,
                              slug: d.slug,
                              name: d.name,
                              isHealthy: d.isHealthy,
                              severity: d.severity,
                              symptoms: d.symptoms,
                              causes: d.causes,
                              organicTreatment: d.organicTreatment,
                              chemicalTreatment: d.chemicalTreatment,
                              prevention: d.prevention,
                              farmingAdvice: d.farmingAdvice,
                              isActive: d.isActive,
                            });
                          }}
                          className="p-1.5 text-dm-accent hover:bg-dm-light rounded-lg cursor-pointer"
                          aria-label="Edit disease"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDisease(d.id)}
                          className="p-1.5 text-dm-danger-text hover:bg-dm-danger-bg rounded-lg cursor-pointer"
                          aria-label="Delete disease"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* AI MODEL & SCANS */}
          {tab === 'ai' && analytics && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
                  <p className="text-xs text-dm-muted">Active Model</p>
                  <p className="text-lg font-mono font-bold text-dm-accent mt-1">Smart Agriculture Engine</p>
                </div>
                <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
                  <p className="text-xs text-dm-muted">Supported Classes</p>
                  <p className="text-lg font-mono font-bold text-dm-ink mt-1 tabular-nums">
                    {analytics.aiModel.supportedCropClasses} crops · {analytics.aiModel.supportedDiseaseClasses} classes
                  </p>
                </div>
                <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
                  <p className="text-xs text-dm-muted">Low-Confidence Scans</p>
                  <p className="text-2xl font-mono font-bold text-[#D97706] mt-1 tabular-nums">
                    {analytics.aiModel.lowConfidencePredictions}
                  </p>
                </div>
                <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
                  <p className="text-xs text-dm-muted">Failed Scans</p>
                  <p className="text-2xl font-mono font-bold text-[#DC2626] mt-1 tabular-nums">
                    {analytics.aiModel.failedPredictions}
                  </p>
                </div>
              </div>
              <AiKnowledgePanel crops={crops} diseases={diseases} />
              <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-dm-border font-bold text-base">
                  Prediction Audit Records ({scans.length})
                </div>
                {scans.length === 0 ? (
                  <p className="p-6 text-sm text-dm-muted">No AI crop scans recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-dm-bg text-dm-muted">
                        <tr>
                          <th className="text-left px-4 py-2.5">Crop</th>
                          <th className="text-left px-4 py-2.5">Prediction</th>
                          <th className="text-right px-4 py-2.5">Confidence</th>
                          <th className="text-left px-4 py-2.5">Status</th>
                          <th className="text-left px-4 py-2.5">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dm-border">
                        {scans.map((s, idx) => (
                          <tr key={String(s.id ?? idx)}>
                            <td className="px-4 py-2.5 font-medium">{String(s.detectedCropName || '—')}</td>
                            <td className="px-4 py-2.5">{String(s.diseaseName || '—')}</td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                              {Math.round(Number(s.confidence ?? 0) * 100)}%
                            </td>
                            <td className="px-4 py-2.5 capitalize">{String(s.status)}</td>
                            <td className="px-4 py-2.5 text-dm-muted">{formatDate(String(s.createdAt ?? ''))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MARKET PRICES (ADD / EDIT / DELETE + LIVE SYNC) */}
          {tab === 'markets' && (
            <div className="space-y-5">
              <div className="bg-dm-surface border border-dm-border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-dm-ink">
                    Live AGMARKNET Mandi Feed (data.gov.in)
                  </h3>
                  <p className="text-xs text-dm-muted mt-0.5">
                    Pull daily APMC prices using your server-side <code className="font-mono">DATA_GOV_API_KEY</code> secret. Existing manual Admin entries are never overwritten.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={syncingPrices}
                  onClick={handleSyncLivePrices}
                  className="min-h-[40px] px-4 bg-dm-primary hover:bg-dm-dark text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingPrices ? 'animate-spin' : ''}`} aria-hidden="true" />
                  {syncingPrices ? 'Syncing...' : 'Sync Live AGMARKNET'}
                </button>
              </div>
              <form onSubmit={handleSavePrice} className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm text-dm-ink">
                  {editingPriceId ? 'Edit Mandi Price Record' : 'Add Mandi Price Record'}
                </h3>
                <div className="grid sm:grid-cols-4 gap-3">
                  <select
                    value={priceForm.cropId}
                    onChange={(e) => setPriceForm({ ...priceForm, cropId: Number(e.target.value) })}
                    className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
                  >
                    {crops.map((c) => (
                      <option key={c.id} value={c.id}>{c.nameEn}</option>
                    ))}
                  </select>
                  <input required placeholder="Mandi Name" value={priceForm.mandiName} onChange={(e) => setPriceForm({ ...priceForm, mandiName: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="District" value={priceForm.district} onChange={(e) => setPriceForm({ ...priceForm, district: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input type="number" required placeholder="Modal Price (INR)" value={priceForm.modalPrice} onChange={(e) => setPriceForm({ ...priceForm, modalPrice: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm font-mono" />
                  <input type="number" required placeholder="Min Price" value={priceForm.minPrice} onChange={(e) => setPriceForm({ ...priceForm, minPrice: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm font-mono" />
                  <input type="number" required placeholder="Max Price" value={priceForm.maxPrice} onChange={(e) => setPriceForm({ ...priceForm, maxPrice: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm font-mono" />
                  <input type="date" required value={priceForm.priceDate} onChange={(e) => setPriceForm({ ...priceForm, priceDate: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <select
                    value={priceForm.sourceType}
                    onChange={(e) => setPriceForm({ ...priceForm, sourceType: e.target.value as 'sample' | 'live' | 'delayed' | 'admin' })}
                    className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
                  >
                    <option value="admin">Admin Verified</option>
                    <option value="sample">Sample Data</option>
                    <option value="live">Live Feed</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  {editingPriceId && (
                    <button type="button" onClick={() => setEditingPriceId(null)} className="px-4 py-2 text-xs font-semibold text-dm-muted cursor-pointer">
                      Cancel
                    </button>
                  )}
                  <button type="submit" className="min-h-[40px] px-5 bg-dm-dark text-white text-xs font-semibold rounded-xl cursor-pointer">
                    {editingPriceId ? 'Update Price' : 'Save Price'}
                  </button>
                </div>
              </form>

              <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full text-xs">
                    <thead className="bg-dm-bg text-dm-muted sticky top-0">
                      <tr>
                        <th className="text-left px-4 py-2.5">Crop</th>
                        <th className="text-left px-4 py-2.5">Mandi</th>
                        <th className="text-right px-4 py-2.5">Modal</th>
                        <th className="text-left px-4 py-2.5">Source / Date</th>
                        <th className="text-right px-4 py-2.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dm-border">
                      {prices.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-2.5 font-semibold">{p.cropName}</td>
                          <td className="px-4 py-2.5">{p.mandiName} · {p.district}</td>
                          <td className="px-4 py-2.5 text-right font-mono font-bold text-dm-accent">{formatCurrency(p.modalPrice)}</td>
                          <td className="px-4 py-2.5 text-dm-muted capitalize">{p.sourceType} · {p.priceDate}</td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPriceId(p.id);
                                setPriceForm({
                                  cropId: p.cropId,
                                  mandiName: p.mandiName,
                                  location: p.location,
                                  district: p.district,
                                  minPrice: String(p.minPrice),
                                  maxPrice: String(p.maxPrice),
                                  modalPrice: String(p.modalPrice),
                                  sourceType: p.sourceType,
                                  priceDate: p.priceDate,
                                });
                              }}
                              className="text-dm-accent font-semibold hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePrice(p.id)}
                              className="text-dm-danger-text font-semibold hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* GOVT SCHEMES (ADD / EDIT / DELETE) */}
          {tab === 'schemes' && (
            <div className="space-y-5">
              <form onSubmit={handleSaveScheme} className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm text-dm-ink">
                  {editingSchemeId ? 'Edit Government Scheme' : 'Add Government Scheme'}
                </h3>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input required placeholder="Slug (e.g., pm-kisan)" value={schemeForm.slug} onChange={(e) => setSchemeForm({ ...schemeForm, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="Scheme Name" value={schemeForm.name} onChange={(e) => setSchemeForm({ ...schemeForm, name: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <select value={schemeForm.scope} onChange={(e) => setSchemeForm({ ...schemeForm, scope: e.target.value as 'central' | 'karnataka' })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface">
                    <option value="central">Central</option>
                    <option value="karnataka">Karnataka</option>
                  </select>
                </div>
                <textarea required rows={2} placeholder="Description" value={schemeForm.description} onChange={(e) => setSchemeForm({ ...schemeForm, description: e.target.value })} className="w-full p-3 border border-dm-border rounded-xl text-sm" />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input required placeholder="Eligibility" value={schemeForm.eligibility} onChange={(e) => setSchemeForm({ ...schemeForm, eligibility: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="Benefits" value={schemeForm.benefits} onChange={(e) => setSchemeForm({ ...schemeForm, benefits: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="Required Documents" value={schemeForm.requiredDocuments} onChange={(e) => setSchemeForm({ ...schemeForm, requiredDocuments: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input required placeholder="Application Procedure" value={schemeForm.applicationProcedure} onChange={(e) => setSchemeForm({ ...schemeForm, applicationProcedure: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input type="url" required placeholder="Official Portal URL" value={schemeForm.officialUrl} onChange={(e) => setSchemeForm({ ...schemeForm, officialUrl: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  <input type="date" required value={schemeForm.lastVerifiedDate} onChange={(e) => setSchemeForm({ ...schemeForm, lastVerifiedDate: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                </div>
                <div className="flex justify-end gap-2">
                  {editingSchemeId && (
                    <button type="button" onClick={() => { setEditingSchemeId(null); setSchemeForm(EMPTY_SCHEME); }} className="px-4 py-2 text-xs font-semibold text-dm-muted cursor-pointer">
                      Cancel
                    </button>
                  )}
                  <button type="submit" className="min-h-[40px] px-5 bg-dm-dark text-white text-xs font-semibold rounded-xl cursor-pointer">
                    {editingSchemeId ? 'Update Scheme' : 'Add Scheme'}
                  </button>
                </div>
              </form>

              <div className="bg-dm-surface border border-dm-border rounded-2xl divide-y divide-dm-border">
                {schemes.map((s) => (
                  <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-dm-ink">{s.name}</p>
                      <p className="text-xs text-dm-muted capitalize">
                        {s.scope} · {s.isPublished ? 'Published' : 'Hidden'} · {s.officialUrl}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSchemePublish(s.id, s.isPublished)}
                        className="px-2.5 py-1 text-xs font-semibold border border-dm-border rounded-lg cursor-pointer"
                      >
                        {s.isPublished ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSchemeId(s.id);
                          setSchemeForm({
                            slug: s.slug,
                            name: s.name,
                            scope: s.scope,
                            description: s.description,
                            eligibility: s.eligibility,
                            benefits: s.benefits,
                            requiredDocuments: s.requiredDocuments,
                            applicationProcedure: s.applicationProcedure,
                            officialUrl: s.officialUrl,
                            lastVerifiedDate: s.lastVerifiedDate,
                            isPublished: s.isPublished,
                          });
                        }}
                        className="p-1.5 text-dm-accent hover:bg-dm-light rounded-lg cursor-pointer"
                        aria-label="Edit scheme"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteScheme(s.id)}
                        className="p-1.5 text-dm-danger-text hover:bg-dm-danger-bg rounded-lg cursor-pointer"
                        aria-label="Delete scheme"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NOTIFICATIONS, FARMER SUCCESS STORIES & PUBLIC BANNER/SUPPORT INFO */}
          {tab === 'notifications' && (
            <div className="space-y-6">
              {/* Public Announcement & Helpline Settings */}
              <form onSubmit={handleSavePublicBanner} className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3">
                <h2 className="font-bold text-base text-dm-ink">Public Banner &amp; Footer Support Info</h2>
                <input
                  value={publicSettings.announcement}
                  onChange={(e) => setPublicSettings({ ...publicSettings, announcement: e.target.value })}
                  placeholder="Optional public announcement banner text..."
                  className="w-full min-h-[42px] px-3.5 border border-dm-border rounded-xl text-sm"
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    value={publicSettings.supportPhone || ''}
                    onChange={(e) => setPublicSettings({ ...publicSettings, supportPhone: e.target.value })}
                    placeholder="Kisan Call Centre Helpline"
                    className="min-h-[42px] px-3.5 border border-dm-border rounded-xl text-sm"
                  />
                  <input
                    value={publicSettings.supportEmail || ''}
                    onChange={(e) => setPublicSettings({ ...publicSettings, supportEmail: e.target.value })}
                    placeholder="Support Email"
                    className="min-h-[42px] px-3.5 border border-dm-border rounded-xl text-sm"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="min-h-[40px] px-5 bg-dm-dark text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    {savingSettings ? 'Saving...' : 'Save Banner & Contact Info'}
                  </button>
                </div>
              </form>

              {/* Farmer Success Stories CRUD */}
              <div className="space-y-4">
                <form onSubmit={handleSaveStory} className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3">
                  <h2 className="font-bold text-base text-dm-ink">
                    {editingStoryId ? 'Edit Farmer Success Story' : 'Add Farmer Success Story'}
                  </h2>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input required placeholder="Farmer Name" value={storyForm.authorName} onChange={(e) => setStoryForm({ ...storyForm, authorName: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                    <input required placeholder="District / Location" value={storyForm.location} onChange={(e) => setStoryForm({ ...storyForm, location: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                    <input placeholder="Photo URL (optional)" value={storyForm.imageUrl} onChange={(e) => setStoryForm({ ...storyForm, imageUrl: e.target.value })} className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm" />
                  </div>
                  <textarea required rows={2} placeholder="Farmer story quote..." value={storyForm.quote} onChange={(e) => setStoryForm({ ...storyForm, quote: e.target.value })} className="w-full p-3 border border-dm-border rounded-xl text-sm" />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4 text-xs text-dm-ink-body">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={storyForm.isSample} onChange={(e) => setStoryForm({ ...storyForm, isSample: e.target.checked })} />
                        <span>Label as Sample Story</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={storyForm.isPublished} onChange={(e) => setStoryForm({ ...storyForm, isPublished: e.target.checked })} />
                        <span>Published on Public Page</span>
                      </label>
                    </div>
                    <div className="flex gap-2">
                      {editingStoryId && (
                        <button type="button" onClick={() => { setEditingStoryId(null); setStoryForm(EMPTY_STORY); }} className="px-3 py-1.5 text-xs font-semibold text-dm-muted cursor-pointer">
                          Cancel
                        </button>
                      )}
                      <button type="submit" className="min-h-[40px] px-5 bg-dm-dark text-white text-xs font-semibold rounded-xl cursor-pointer">
                        {editingStoryId ? 'Update Story' : 'Publish Story'}
                      </button>
                    </div>
                  </div>
                </form>

                <div className="bg-dm-surface border border-dm-border rounded-2xl divide-y divide-dm-border">
                  {stories.length === 0 ? (
                    <p className="p-5 text-sm text-dm-muted">No farmer success stories yet.</p>
                  ) : (
                    stories.map((st) => (
                      <div key={st.id} className="p-4 flex items-start justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-semibold text-dm-ink">
                            {st.authorName} ({st.location}){' '}
                            {st.isSample && <span className="text-xs text-dm-amber-text font-medium">· Sample</span>}
                            {!st.isPublished && <span className="text-xs text-dm-danger-text font-medium">· Hidden</span>}
                          </p>
                          <p className="text-xs text-dm-muted mt-0.5">{st.quote}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStoryId(st.id);
                              setStoryForm({
                                authorName: st.authorName,
                                location: st.location,
                                cropSlug: st.cropSlug,
                                quote: st.quote,
                                imageUrl: st.imageUrl || '',
                                isSample: st.isSample,
                                isPublished: st.isPublished,
                              });
                            }}
                            className="p-1.5 text-dm-accent hover:bg-dm-light rounded-lg cursor-pointer"
                            aria-label="Edit story"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStory(st.id)}
                            className="p-1.5 text-dm-danger-text hover:bg-dm-danger-bg rounded-lg cursor-pointer"
                            aria-label="Delete story"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Broadcast Notification */}
              <form onSubmit={handleSendNotification} className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3">
                <h2 className="font-bold text-base text-dm-ink">Broadcast Platform Notification</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <select value={notifForm.targetRole} onChange={(e) => setNotifForm({ ...notifForm, targetRole: e.target.value })} className="min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface">
                    <option value="all">All Users</option>
                    <option value="farmer">Farmers Only</option>
                    <option value="provider">Service Providers Only</option>
                  </select>
                  <select value={notifForm.type} onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value })} className="min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface">
                    <option value="info">Advisory / Info</option>
                    <option value="alert">Weather / Pest Alert</option>
                    <option value="scheme">Scheme Announcement</option>
                  </select>
                </div>
                <input required placeholder="Notification Title" value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} className="w-full min-h-[42px] px-3.5 border border-dm-border rounded-xl text-sm" />
                <textarea required rows={3} placeholder="Write message..." value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} className="w-full p-3.5 border border-dm-border rounded-xl text-sm" />
                <button type="submit" className="min-h-[42px] px-5 bg-dm-primary text-white text-sm font-semibold rounded-xl cursor-pointer">
                  Send Broadcast
                </button>
              </form>
            </div>
          )}

          {/* AUDIT LOGS */}
          {tab === 'logs' && (
            <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-dm-border font-bold text-base">
                Admin Activity Logs ({logs.length})
              </div>
              {logs.length === 0 ? (
                <p className="p-6 text-sm text-dm-muted">No admin activity logged yet.</p>
              ) : (
                <div className="divide-y divide-dm-border">
                  {logs.map((l) => (
                    <div key={l.id} className="px-5 py-3 text-sm flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="font-semibold text-dm-ink">{l.action}</p>
                        <p className="text-xs text-dm-muted">{l.details}</p>
                      </div>
                      <p className="text-xs text-dm-muted">
                        {l.adminEmail} · {formatDate(l.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
