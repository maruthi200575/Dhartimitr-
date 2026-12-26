import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  ShieldAlert,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark.tsx';
import { ServiceVisual } from '../../components/common/ServiceVisual.tsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.tsx';
import { NearbyServicesPage } from '../farmer/NearbyServicesPage.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type {
  NotificationItem,
  ProviderProfile,
  ServiceCategory,
  ServiceEnquiry,
  ServiceListing,
} from '../../types/dartimitr.ts';
import {
  compressImageToDataUrl,
  extractDirectImageUrl,
  formatDate,
} from '../../utils/format.ts';

type ProviderSection =
  | 'overview'
  | 'listings'
  | 'farmer-services'
  | 'enquiries'
  | 'profile'
  | 'reviews'
  | 'notifications';

interface DistrictOption {
  name: string;
  lat: number;
  lng: number;
}

interface ProviderStats {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  totalEnquiries: number;
  unansweredEnquiries: number;
  profileViews: number;
  avgRating: number;
}

interface ReviewItem {
  id: number;
  listingId: number;
  serviceName?: string;
  farmerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ListingFormState {
  categoryId: number;
  serviceName: string;
  description: string;
  address: string;
  district: string;
  contactNumber: string;
  latitude: string;
  longitude: string;
  availableProducts: string;
  pricingInfo: string;
  workingHours: string;
  imageUrl: string;
  isAvailable: boolean;
}

function makeEmptyListingForm(
  defaultCategoryId: number,
  profile?: ProviderProfile | null,
): ListingFormState {
  return {
    categoryId: defaultCategoryId,
    serviceName: '',
    description: '',
    address: profile?.address || '',
    district: profile?.district || 'Bengaluru Rural',
    contactNumber: profile?.phone || '',
    latitude: String(profile?.latitude ?? 12.9716),
    longitude: String(profile?.longitude ?? 77.5946),
    availableProducts: '',
    pricingInfo: '',
    workingHours: profile?.workingHours || '8:00 AM - 7:00 PM',
    imageUrl: '',
    isAvailable: true,
  };
}

const INPUT_CLS =
  'min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted focus:outline-none focus:ring-2 focus:ring-dm-primary/30';

export function ProviderApp() {
  const { appUser, logout } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [section, setSection] = useState<ProviderSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [stats, setStats] = useState<ProviderStats>({
    totalListings: 0,
    activeListings: 0,
    pendingListings: 0,
    totalEnquiries: 0,
    unansweredEnquiries: 0,
    profileViews: 0,
    avgRating: 0,
  });
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [listings, setListings] = useState<ServiceListing[]>([]);
  const [enquiries, setEnquiries] = useState<ServiceEnquiry[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Business Profile form
  const [bizForm, setBizForm] = useState({
    businessName: '',
    description: '',
    address: '',
    district: 'Bengaluru Rural',
    phone: '',
    email: '',
    latitude: '12.9716',
    longitude: '77.5946',
    workingHours: '8:00 AM - 7:00 PM',
  });
  const [savingBiz, setSavingBiz] = useState(false);

  // Add / Edit Service Listing form
  const [showListingForm, setShowListingForm] = useState(false);
  const [editingListingId, setEditingListingId] = useState<number | null>(null);
  const [listingForm, setListingForm] = useState<ListingFormState>(() =>
    makeEmptyListingForm(1, null),
  );
  const [savingListing, setSavingListing] = useState(false);
  const [listingFormError, setListingFormError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const [replyingId, setReplyingId] = useState<number | null>(null);

  const resolvedPreviewUrl = extractDirectImageUrl(listingForm.imageUrl);

  useEffect(() => {
    setPreviewFailed(false);
  }, [resolvedPreviewUrl]);

  const loadAll = useCallback(async () => {
    const [ovRes, catRes, distRes, listRes, enqRes, notRes] = await Promise.all([
      authFetch('/api/provider/overview'),
      fetch('/api/public/service-categories', { cache: 'no-store' }),
      fetch('/api/public/districts'),
      authFetch('/api/provider/listings'),
      authFetch('/api/provider/enquiries'),
      authFetch('/api/provider/notifications'),
    ]);
    if (ovRes.ok) {
      const data = (await ovRes.json()) as {
        profile: ProviderProfile;
        stats: ProviderStats;
        reviews: ReviewItem[];
      };
      setProfile(data.profile);
      setStats(data.stats);
      setReviews(data.reviews);
      setBizForm({
        businessName: data.profile.businessName || '',
        description: data.profile.description || '',
        address: data.profile.address || '',
        district: data.profile.district || 'Bengaluru Rural',
        phone: data.profile.phone || '',
        email: data.profile.email || appUser?.email || '',
        latitude: String(data.profile.latitude ?? 12.9716),
        longitude: String(data.profile.longitude ?? 77.5946),
        workingHours: data.profile.workingHours || '8:00 AM - 7:00 PM',
      });
    }
    if (catRes.ok) {
      const cats = ((await catRes.json()) as { categories: ServiceCategory[] }).categories;
      setCategories(cats);
      if (cats.length > 0) {
        setListingForm((prev) =>
          cats.some((c) => c.id === prev.categoryId)
            ? prev
            : { ...prev, categoryId: cats[0].id },
        );
      }
    }
    if (distRes.ok) {
      const data = (await distRes.json()) as { districts: DistrictOption[] };
      setDistricts(data.districts ?? []);
    }
    if (listRes.ok) {
      setListings(((await listRes.json()) as { listings: ServiceListing[] }).listings);
    }
    if (enqRes.ok) {
      setEnquiries(((await enqRes.json()) as { enquiries: ServiceEnquiry[] }).enquiries);
    }
    if (notRes.ok) {
      setNotifications(
        ((await notRes.json()) as { notifications: NotificationItem[] }).notifications,
      );
    }
  }, [appUser?.email]);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const openAddListing = () => {
    setEditingListingId(null);
    setListingFormError('');
    setListingForm(makeEmptyListingForm(categories[0]?.id ?? 1, profile));
    setSection('listings');
    setShowListingForm(true);
  };

  const openEditListing = (item: ServiceListing) => {
    setEditingListingId(item.id);
    setListingFormError('');
    setListingForm({
      categoryId: item.categoryId,
      serviceName: item.serviceName || '',
      description: item.description || '',
      address: item.address || '',
      district: item.district || 'Bengaluru Rural',
      contactNumber: item.contactNumber || '',
      latitude: String(item.latitude ?? 12.9716),
      longitude: String(item.longitude ?? 77.5946),
      availableProducts: item.availableProducts || '',
      pricingInfo: item.pricingInfo || '',
      workingHours: item.workingHours || '8:00 AM - 7:00 PM',
      imageUrl: extractDirectImageUrl(item.imageUrl),
      isAvailable: item.isAvailable,
    });
    setSection('listings');
    setShowListingForm(true);
  };

  const handleDistrictChange = (name: string) => {
    const match = districts.find((d) => d.name === name);
    setListingForm((prev) => ({
      ...prev,
      district: name,
      latitude: match ? String(match.lat) : prev.latitude,
      longitude: match ? String(match.lng) : prev.longitude,
    }));
  };

  const handleBizDistrictChange = (name: string) => {
    const match = districts.find((d) => d.name === name);
    setBizForm((prev) => ({
      ...prev,
      district: name,
      latitude: match ? String(match.lat) : prev.latitude,
      longitude: match ? String(match.lng) : prev.longitude,
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 960);
      setListingForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      setPreviewFailed(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load image.', 'error');
    }
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBiz(true);
    try {
      const res = await authFetch('/api/provider/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...bizForm,
          latitude: Number(bizForm.latitude) || 12.9716,
          longitude: Number(bizForm.longitude) || 77.5946,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save business profile.');
      showToast('Business profile saved.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save business profile.', 'error');
    } finally {
      setSavingBiz(false);
    }
  };

  const handleSubmitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setListingFormError('');
    setSavingListing(true);
    try {
      const payload = {
        ...listingForm,
        categoryId: Number(listingForm.categoryId) || categories[0]?.id || 1,
        latitude: Number(listingForm.latitude) || 12.9716,
        longitude: Number(listingForm.longitude) || 77.5946,
        imageUrl: extractDirectImageUrl(listingForm.imageUrl),
      };
      const url = editingListingId
        ? `/api/provider/listings/${editingListingId}`
        : '/api/provider/listings';
      const method = editingListingId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        listing?: { approvalStatus?: string };
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not save service listing.');
      }
      const status = data.listing?.approvalStatus;
      showToast(
        editingListingId
          ? status === 'approved'
            ? 'Service updated and synced with the Farmer Services page.'
            : status === 'rejected'
              ? 'Service updated. It is currently rejected by Admin.'
              : 'Service updated. Waiting for Admin approval before publishing.'
          : 'Service submitted for Admin approval. It will appear in Nearby Services once approved.',
        'success',
      );
      setShowListingForm(false);
      setEditingListingId(null);
      setListingForm(makeEmptyListingForm(categories[0]?.id ?? 1, profile));
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save service listing.';
      setListingFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingListing(false);
    }
  };

  const handleDeleteListing = async (id: number) => {
    try {
      const res = await authFetch(`/api/provider/listings/${id}`, { method: 'DELETE' });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to delete listing.');
      if (editingListingId === id) {
        setShowListingForm(false);
        setEditingListingId(null);
      }
      showToast('Listing deleted.', 'info');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete listing.', 'error');
    }
  };

  const handleToggleAvailability = async (item: ServiceListing) => {
    try {
      const res = await authFetch(`/api/provider/listings/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          categoryId: item.categoryId,
          serviceName: item.serviceName,
          description: item.description,
          address: item.address,
          district: item.district,
          contactNumber: item.contactNumber,
          latitude: item.latitude,
          longitude: item.longitude,
          availableProducts: item.availableProducts || '',
          pricingInfo: item.pricingInfo || '',
          workingHours: item.workingHours || '8:00 AM - 7:00 PM',
          imageUrl: item.imageUrl || '',
          isAvailable: !item.isAvailable,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update availability.');
      showToast(
        item.isAvailable
          ? 'Listing paused (hidden from Farmer Services page).'
          : 'Listing activated and visible on Farmer Services page.',
        'info',
      );
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update availability.', 'error');
    }
  };

  const handleRespondEnquiry = async (
    id: number,
    status: 'answered' | 'accepted' | 'rejected',
  ) => {
    const text = (replyText[id] || '').trim() || `Status updated to ${status}.`;
    setReplyingId(id);
    try {
      const res = await authFetch(`/api/provider/enquiries/${id}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ providerResponse: text, status }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to send response.');
      setReplyText((prev) => ({ ...prev, [id]: '' }));
      showToast('Enquiry response sent.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send response.', 'error');
    } finally {
      setReplyingId(null);
    }
  };

  const navItems: Array<{ id: ProviderSection; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'listings', label: 'Service Listings', icon: <Store className="w-4 h-4" /> },
    {
      id: 'farmer-services',
      label: 'Farmer Services Page',
      icon: <ExternalLink className="w-4 h-4" />,
    },
    { id: 'enquiries', label: 'Customer Enquiries', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'reviews', label: 'Ratings & Reviews', icon: <Star className="w-4 h-4" /> },
    { id: 'profile', label: 'Business Profile', icon: <Building2 className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
  ];

  const verStatus = profile?.verificationStatus || 'pending';

  return (
    <div className="min-h-screen bg-dm-bg flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 bg-dm-surface border-r border-dm-border flex-col shrink-0">
        <div className="h-16 px-5 border-b border-dm-border flex items-center">
          <BrandMark compact />
        </div>
        <div className="px-5 py-4 border-b border-dm-border">
          <p className="font-semibold text-sm text-dm-ink truncate">
            {profile?.businessName || 'My Business'}
          </p>
          <p className="text-xs text-dm-muted mt-0.5 capitalize flex items-center gap-1.5">
            {verStatus === 'verified' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
            ) : verStatus === 'rejected' ? (
              <ShieldAlert className="w-3.5 h-3.5 text-[#DC2626]" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-[#D97706]" />
            )}
            <span>{verStatus} provider</span>
          </p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                section === item.id
                  ? 'bg-dm-light text-dm-accent font-semibold'
                  : 'text-dm-muted hover:bg-dm-bg hover:text-dm-ink'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
          <div className="pt-2 mt-2 border-t border-dm-border">
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-dm-danger-text hover:bg-dm-danger-bg cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/40 flex">
          <div className="w-64 bg-dm-surface h-full flex flex-col border-r border-dm-border">
            <div className="h-16 px-4 border-b border-dm-border flex items-center justify-between">
              <BrandMark compact />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-2 text-dm-muted cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-3 border-b border-dm-border">
              <p className="font-semibold text-sm text-dm-ink truncate">
                {profile?.businessName || 'My Business'}
              </p>
              <p className="text-xs text-dm-muted capitalize">{verStatus} provider</p>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                    section === item.id
                      ? 'bg-dm-light text-dm-accent font-semibold'
                      : 'text-dm-muted hover:bg-dm-bg'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
              <div className="pt-2 mt-2 border-t border-dm-border">
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-dm-danger-text hover:bg-dm-danger-bg cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-dm-surface border-b border-dm-border px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-dm-muted hover:bg-dm-bg cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-base sm:text-lg text-dm-ink truncate">
              Service Provider Portal · {navItems.find((n) => n.id === section)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setSection('farmer-services')}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 bg-dm-surface border border-dm-border hover:bg-dm-light text-dm-accent text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Farmer Services
            </button>
            <button
              type="button"
              onClick={openAddListing}
              className="min-h-[38px] px-3.5 py-1.5 bg-dm-primary hover:bg-dm-dark text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Service
            </button>
            <button
              type="button"
              onClick={logout}
              className="min-h-[38px] px-3 py-1.5 border border-dm-danger-border bg-dm-danger-bg text-dm-danger-text hover:opacity-90 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {section === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    label: 'Total Service Listings',
                    value: stats.totalListings,
                    target: 'listings' as ProviderSection,
                  },
                  {
                    label: 'Live on Farmer Page',
                    value: stats.activeListings,
                    target: 'farmer-services' as ProviderSection,
                  },
                  {
                    label: 'Pending Review',
                    value: stats.pendingListings,
                    target: 'listings' as ProviderSection,
                  },
                  {
                    label: 'Total Customer Enquiries',
                    value: stats.totalEnquiries,
                    target: 'enquiries' as ProviderSection,
                  },
                  {
                    label: 'Unanswered Enquiries',
                    value: stats.unansweredEnquiries,
                    target: 'enquiries' as ProviderSection,
                  },
                  {
                    label: 'Business Profile Views',
                    value: stats.profileViews,
                    target: 'profile' as ProviderSection,
                  },
                ].map((k) => (
                  <button
                    key={k.label}
                    type="button"
                    onClick={() => setSection(k.target)}
                    className="text-left bg-dm-surface border border-dm-border hover:border-dm-accent-soft rounded-2xl p-5 transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-dm-muted">{k.label}</p>
                    <p className="text-3xl font-mono font-bold tabular-nums text-dm-ink mt-2">
                      {k.value}
                    </p>
                  </button>
                ))}
              </div>
              <div className="bg-dm-surface border border-dm-border rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="font-bold text-base text-dm-ink">
                    Account Verification & Farmer Services Link
                  </h2>
                  <p className="text-sm text-dm-muted mt-1">
                    Your business status is <strong className="capitalize text-dm-ink">{verStatus}</strong>. Every new service you submit goes to Admin for review first and publishes to Nearby Services right after approval. Providers can preview the live services page only—farmer private profiles and crop scan history remain protected.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openAddListing}
                    className="min-h-[40px] px-4 bg-dm-primary hover:bg-dm-dark text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    + Add Service Listing
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('farmer-services')}
                    className="min-h-[40px] px-4 border border-dm-border bg-dm-bg hover:bg-dm-light text-dm-accent text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    Open Farmer Services Page
                  </button>
                </div>
              </div>
            </>
          )}

          {section === 'listings' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-lg text-dm-ink">
                    Your Service Listings ({listings.length})
                  </h2>
                  <p className="text-xs text-dm-muted">
                    Add or edit services here. New services require Admin approval before appearing in Farmer Nearby Services.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSection('farmer-services')}
                    className="min-h-[40px] px-3.5 border border-dm-border bg-dm-surface hover:bg-dm-light text-dm-accent text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    View on Farmer Page
                  </button>
                  <button
                    type="button"
                    onClick={openAddListing}
                    className="min-h-[40px] px-4 bg-dm-primary hover:bg-dm-dark text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add Service
                  </button>
                </div>
              </div>

              {showListingForm && (
                <form
                  onSubmit={handleSubmitListing}
                  className="bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-lg text-dm-ink">
                      {editingListingId ? 'Edit Service Listing' : 'Add New Service Listing'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setShowListingForm(false);
                        setEditingListingId(null);
                        setListingFormError('');
                      }}
                      className="text-sm text-dm-muted hover:text-dm-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  {listingFormError && (
                    <div className="p-3 rounded-xl bg-dm-danger-bg border border-dm-danger-border text-xs text-dm-danger-text">
                      {listingFormError}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>Service / Shop Name *</span>
                      <input
                        required
                        minLength={2}
                        placeholder="e.g., Sri Kaveri Certified Seed Kendra"
                        value={listingForm.serviceName}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, serviceName: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>Category *</span>
                      <select
                        value={listingForm.categoryId}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, categoryId: Number(e.target.value) })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nameEn}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>District *</span>
                      {districts.length > 0 ? (
                        <select
                          value={listingForm.district}
                          onChange={(e) => handleDistrictChange(e.target.value)}
                          className={`w-full ${INPUT_CLS}`}
                        >
                          {!districts.some((d) => d.name === listingForm.district) && (
                            <option value={listingForm.district}>{listingForm.district}</option>
                          )}
                          {districts.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          required
                          placeholder="District"
                          value={listingForm.district}
                          onChange={(e) =>
                            setListingForm({ ...listingForm, district: e.target.value })
                          }
                          className={`w-full ${INPUT_CLS}`}
                        />
                      )}
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>Contact Number *</span>
                      <input
                        required
                        minLength={6}
                        placeholder="e.g., 9845011201"
                        value={listingForm.contactNumber}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, contactNumber: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted sm:col-span-2">
                      <span>Address *</span>
                      <input
                        required
                        minLength={2}
                        placeholder="Street, market yard, or landmark"
                        value={listingForm.address}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, address: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>Pricing Info</span>
                      <input
                        placeholder="e.g., Tractor ₹900/hr or Starts ₹180/kg"
                        value={listingForm.pricingInfo}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, pricingInfo: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>Working Hours</span>
                      <input
                        placeholder="8:00 AM - 7:00 PM"
                        value={listingForm.workingHours}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, workingHours: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted sm:col-span-2">
                      <span>Available Products / Equipment</span>
                      <input
                        placeholder="e.g., Jyothi Paddy seeds, NPK 19:19:19, 7-ft Rotavator"
                        value={listingForm.availableProducts}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, availableProducts: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>Latitude (for map pin)</span>
                      <input
                        type="number"
                        step="any"
                        value={listingForm.latitude}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, latitude: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-dm-muted">
                      <span>Longitude (for map pin)</span>
                      <input
                        type="number"
                        step="any"
                        value={listingForm.longitude}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, longitude: e.target.value })
                        }
                        className={`w-full ${INPUT_CLS}`}
                      />
                    </label>
                  </div>

                  {/* Image URL / Upload / Live Preview */}
                  <div className="grid sm:grid-cols-[1fr_180px] gap-4 items-start p-4 rounded-xl bg-dm-bg border border-dm-border">
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-dm-muted">
                        Service Image URL (direct link or paste Google Images link)
                        <input
                          placeholder="https://example.com/shop-photo.jpg"
                          value={listingForm.imageUrl}
                          onChange={(e) =>
                            setListingForm({
                              ...listingForm,
                              imageUrl: extractDirectImageUrl(e.target.value),
                            })
                          }
                          className={`mt-1 w-full ${INPUT_CLS}`}
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="min-h-[36px] px-3 bg-dm-surface border border-dm-border hover:bg-dm-light text-dm-accent text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          Upload Photo
                        </button>
                        {listingForm.imageUrl && (
                          <button
                            type="button"
                            onClick={() => setListingForm({ ...listingForm, imageUrl: '' })}
                            className="min-h-[36px] px-3 border border-dm-border text-xs text-dm-muted hover:text-dm-ink rounded-lg cursor-pointer"
                          >
                            Clear Image
                          </button>
                        )}
                      </div>
                      {resolvedPreviewUrl && previewFailed && (
                        <p className="text-xs text-dm-danger-text">
                          This image URL could not be loaded. Use a direct .jpg/.png/.webp image link or click Upload Photo.
                        </p>
                      )}
                    </div>
                    <div className="w-full aspect-[16/10] rounded-xl overflow-hidden border border-dm-border bg-dm-light">
                      {resolvedPreviewUrl && !previewFailed ? (
                        <img
                          key={resolvedPreviewUrl}
                          src={resolvedPreviewUrl}
                          alt="Service preview"
                          referrerPolicy="no-referrer"
                          onError={() => setPreviewFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ServiceVisual
                          categorySlug={
                            categories.find((c) => c.id === listingForm.categoryId)?.slug
                          }
                          imageUrl=""
                          alt="Preview"
                        />
                      )}
                    </div>
                  </div>

                  <label className="space-y-1 text-xs font-medium text-dm-muted block">
                    <span>Description *</span>
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      placeholder="Describe the services, equipment, seeds, or advisory farmers can get here..."
                      value={listingForm.description}
                      onChange={(e) =>
                        setListingForm({ ...listingForm, description: e.target.value })
                      }
                      className="w-full p-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted focus:outline-none focus:ring-2 focus:ring-dm-primary/30"
                    />
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm text-dm-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={listingForm.isAvailable}
                      onChange={(e) =>
                        setListingForm({ ...listingForm, isAvailable: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#218C52]"
                    />
                    <span>Available for farmers once approved by Admin</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={savingListing}
                      className="min-h-[44px] px-5 bg-dm-primary hover:bg-dm-dark text-white font-semibold text-sm rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {savingListing
                        ? 'Saving...'
                        : editingListingId
                          ? 'Save Service Changes'
                          : 'Submit for Admin Approval'}
                    </button>
                  </div>
                </form>
              )}

              {listings.length === 0 ? (
                <div className="bg-dm-surface border border-dm-border rounded-2xl p-8 text-center text-sm text-dm-muted">
                  No listings submitted yet. Click <strong>Add Service</strong> to send your first service for Admin approval.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {listings.map((item) => {
                    const isLive = item.approvalStatus === 'approved' && item.isAvailable;
                    return (
                      <div
                        key={item.id}
                        className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-[16/7] w-full overflow-hidden border-b border-dm-border bg-dm-light">
                            <ServiceVisual
                              categorySlug={item.categorySlug}
                              imageUrl={item.imageUrl}
                              alt={item.serviceName}
                            />
                          </div>
                          <div className="p-5 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-dm-accent-soft">
                                  {item.categoryName} ·{' '}
                                  <span
                                    className={
                                      isLive
                                        ? 'text-[#16A34A]'
                                        : item.approvalStatus === 'rejected'
                                          ? 'text-[#DC2626]'
                                          : 'text-[#D97706]'
                                    }
                                  >
                                    {isLive
                                      ? 'Approved · Live'
                                      : item.approvalStatus === 'rejected'
                                        ? 'Rejected by Admin'
                                        : item.approvalStatus === 'pending'
                                          ? 'Pending Admin Approval'
                                          : 'Approved · Paused'}
                                  </span>
                                </p>
                                <h3 className="font-bold text-dm-ink mt-0.5">{item.serviceName}</h3>
                                <p className="text-xs text-dm-muted">
                                  {item.district} · {item.contactNumber}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditListing(item)}
                                  className="p-2 text-dm-muted hover:text-dm-accent cursor-pointer"
                                  aria-label={`Edit ${item.serviceName}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteListing(item.id)}
                                  className="p-2 text-dm-muted hover:text-[#DC2626] cursor-pointer"
                                  aria-label={`Delete ${item.serviceName}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <p className="text-sm text-dm-muted">{item.description}</p>
                            {item.pricingInfo && (
                              <p className="text-xs font-medium text-dm-accent">
                                Pricing: {item.pricingInfo}
                              </p>
                            )}
                            {item.workingHours && (
                              <p className="text-xs text-dm-muted">Hours: {item.workingHours}</p>
                            )}
                          </div>
                        </div>

                        <div className="px-5 py-3 border-t border-dm-border flex flex-wrap items-center justify-between gap-2 text-xs bg-dm-bg/40">
                          <button
                            type="button"
                            onClick={() => setSection('farmer-services')}
                            className="font-semibold text-dm-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            Farmer View
                          </button>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => openEditListing(item)}
                              className="font-semibold text-dm-ink hover:text-dm-accent cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleAvailability(item)}
                              className="font-semibold text-dm-accent hover:underline cursor-pointer"
                            >
                              {item.isAvailable ? 'Pause Listing' : 'Activate Listing'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'farmer-services' && (
            <NearbyServicesPage
              categories={categories}
              previewOnly
              onBackToListings={() => setSection('listings')}
            />
          )}

          {section === 'enquiries' && (
            <div className="space-y-4">
              {enquiries.length === 0 ? (
                <div className="bg-dm-surface border border-dm-border rounded-2xl p-8 text-center text-sm text-dm-muted">
                  No customer enquiries yet. Enquiries sent by farmers from the Nearby Services page appear here.
                </div>
              ) : (
                enquiries.map((e) => (
                  <div
                    key={e.id}
                    className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-dm-ink">{e.serviceName}</p>
                        <p className="text-xs text-dm-muted">
                          From {e.farmerName}{' '}
                          {e.farmerPhone ? `· ${e.farmerPhone}` : ''} · {formatDate(e.createdAt)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold capitalize text-dm-accent-soft">
                        {e.status}
                      </span>
                    </div>
                    <p className="text-sm text-dm-ink bg-dm-bg p-3 rounded-xl">{e.message}</p>
                    {e.providerResponse && (
                      <p className="text-xs text-dm-accent">
                        <strong>Your reply:</strong> {e.providerResponse}
                      </p>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <input
                        value={replyText[e.id] || ''}
                        onChange={(ev) =>
                          setReplyText((prev) => ({ ...prev, [e.id]: ev.target.value }))
                        }
                        placeholder="Write response to farmer..."
                        className={`flex-1 ${INPUT_CLS}`}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={replyingId === e.id}
                          onClick={() => handleRespondEnquiry(e.id, 'accepted')}
                          className="px-3 py-2 text-xs font-semibold bg-dm-primary text-white rounded-xl cursor-pointer disabled:opacity-60"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={replyingId === e.id}
                          onClick={() => handleRespondEnquiry(e.id, 'answered')}
                          className="px-3 py-2 text-xs font-semibold border border-dm-border rounded-xl text-dm-accent cursor-pointer disabled:opacity-60"
                        >
                          Reply
                        </button>
                        <button
                          type="button"
                          disabled={replyingId === e.id}
                          onClick={() => handleRespondEnquiry(e.id, 'rejected')}
                          className="px-3 py-2 text-xs font-semibold border border-dm-danger-border text-dm-danger-text rounded-xl cursor-pointer disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {section === 'profile' && (
            <div className="space-y-6 max-w-2xl">
              <form
                onSubmit={handleSaveBusiness}
                className="bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-bold text-lg text-dm-ink">Business Profile Management</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs font-medium text-dm-muted">
                    <span>Business Name *</span>
                    <input
                      required
                      placeholder="Business Name"
                      value={bizForm.businessName}
                      onChange={(e) => setBizForm({ ...bizForm, businessName: e.target.value })}
                      className={`w-full ${INPUT_CLS}`}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-dm-muted">
                    <span>District *</span>
                    {districts.length > 0 ? (
                      <select
                        value={bizForm.district}
                        onChange={(e) => handleBizDistrictChange(e.target.value)}
                        className={`w-full ${INPUT_CLS}`}
                      >
                        {!districts.some((d) => d.name === bizForm.district) && (
                          <option value={bizForm.district}>{bizForm.district}</option>
                        )}
                        {districts.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required
                        placeholder="District"
                        value={bizForm.district}
                        onChange={(e) => setBizForm({ ...bizForm, district: e.target.value })}
                        className={`w-full ${INPUT_CLS}`}
                      />
                    )}
                  </label>
                  <label className="space-y-1 text-xs font-medium text-dm-muted">
                    <span>Phone</span>
                    <input
                      placeholder="Phone"
                      value={bizForm.phone}
                      onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                      className={`w-full ${INPUT_CLS}`}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-dm-muted">
                    <span>Working Hours</span>
                    <input
                      placeholder="Working Hours"
                      value={bizForm.workingHours}
                      onChange={(e) => setBizForm({ ...bizForm, workingHours: e.target.value })}
                      className={`w-full ${INPUT_CLS}`}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-dm-muted sm:col-span-2">
                    <span>Full Address *</span>
                    <input
                      required
                      placeholder="Full Address"
                      value={bizForm.address}
                      onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                      className={`w-full ${INPUT_CLS}`}
                    />
                  </label>
                </div>
                <label className="space-y-1 text-xs font-medium text-dm-muted block">
                  <span>Business Description</span>
                  <textarea
                    rows={3}
                    placeholder="Business description"
                    value={bizForm.description}
                    onChange={(e) => setBizForm({ ...bizForm, description: e.target.value })}
                    className="w-full p-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted"
                  />
                </label>
                <button
                  type="submit"
                  disabled={savingBiz}
                  className="min-h-[44px] px-5 bg-dm-primary hover:bg-dm-dark text-white font-semibold text-sm rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {savingBiz ? 'Saving...' : 'Save Business Profile'}
                </button>
              </form>

              <div className="bg-dm-surface border border-dm-border rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-dm-ink">Account Session</h3>
                  <p className="text-xs text-dm-muted mt-0.5">
                    Signed in as <strong className="text-dm-ink">{appUser?.email}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="min-h-[42px] px-4 border border-dm-danger-border bg-dm-danger-bg text-dm-danger-text font-semibold text-sm rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {section === 'reviews' && (
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-lg text-dm-ink">
                Ratings & Reviews {reviews.length > 0 ? `(Avg ${stats.avgRating} / 5)` : ''}
              </h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-dm-muted">
                  No farmer reviews yet. Farmers can rate your services from the Nearby Services page.
                </p>
              ) : (
                <div className="divide-y divide-dm-border">
                  {reviews.map((r) => (
                    <div key={r.id} className="py-3 text-sm space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-dm-ink">
                          {r.farmerName} · {r.rating}/5 stars
                          {r.serviceName ? (
                            <span className="font-normal text-dm-muted"> — {r.serviceName}</span>
                          ) : null}
                        </p>
                        <span className="text-xs text-dm-muted">{formatDate(r.createdAt)}</span>
                      </div>
                      {r.comment && <p className="text-dm-muted">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'notifications' && (
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-3">
              <h2 className="font-bold text-lg text-dm-ink">Notifications</h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-dm-muted">No notifications right now.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-4 rounded-xl bg-dm-bg border border-dm-border">
                    <p className="font-semibold text-sm text-dm-ink">{n.title}</p>
                    <p className="text-xs text-dm-muted mt-1">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
