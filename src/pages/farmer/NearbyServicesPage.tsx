import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Clock,
  LocateFixed,
  MapPin,
  Navigation,
  Package,
  Phone,
  RefreshCw,
  Search,
  Send,
  Star,
  X,
  ArrowLeft,
} from 'lucide-react';
import { ServiceVisual } from '../../components/common/ServiceVisual.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type { ServiceCategory, ServiceListing } from '../../types/dartimitr.ts';

interface NearbyServicesPageProps {
  categories: ServiceCategory[];
  /** Farmer's active district for prioritizing nearby services in their location. */
  farmerDistrict?: string;
  /** Optional GPS coordinates from the farmer dashboard or browser geolocation. */
  farmerCoords?: { lat: number; lng: number } | null;
  /** When viewed inside the Service Provider portal (services-only preview, no private farmer actions). */
  previewOnly?: boolean;
  onBackToListings?: () => void;
}

function buildSafePopupNode(service: ServiceListing): HTMLElement {
  const container = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = service.serviceName;
  container.appendChild(title);
  container.appendChild(document.createElement('br'));

  const meta = document.createElement('span');
  meta.textContent = `${service.categoryName} · ${service.district}`;
  container.appendChild(meta);
  container.appendChild(document.createElement('br'));

  const contact = document.createElement('span');
  contact.textContent = service.contactNumber;
  container.appendChild(contact);
  return container;
}

export function NearbyServicesPage({
  categories,
  farmerDistrict,
  farmerCoords,
  previewOnly = false,
  onBackToListings,
}: NearbyServicesPageProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [categorySlug, setCategorySlug] = useState('all');
  const [search, setSearch] = useState('');
  const [locationScope, setLocationScope] = useState<'karnataka' | 'india'>('karnataka');
  const [districts, setDistricts] = useState<string[]>([]);
  const [indiaLocations, setIndiaLocations] = useState<Array<{ name: string; state?: string }>>([]);
  const [selectedDistrict, setSelectedDistrict] = useState(farmerDistrict || 'all');
  const [onlySelectedDistrict, setOnlySelectedDistrict] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(farmerCoords ?? null);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [matchedLocalCount, setMatchedLocalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [enquiryTarget, setEnquiryTarget] = useState<ServiceListing | null>(null);
  const [enquiryMsg, setEnquiryMsg] = useState('');
  const [sendingEnquiry, setSendingEnquiry] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<ServiceListing | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [sendingReview, setSendingReview] = useState(false);

  useEffect(() => {
    if (farmerCoords) setCoords(farmerCoords);
  }, [farmerCoords]);

  useEffect(() => {
    if (farmerDistrict) {
      setSelectedDistrict((prev) => (prev === 'all' ? farmerDistrict : prev));
    }
  }, [farmerDistrict]);

  useEffect(() => {
    fetch('/api/public/districts')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            districts?: Array<{ name: string }>;
            indiaLocations?: Array<{ name: string; state?: string }>;
          } | null,
        ) => {
          if (data?.districts) {
            setDistricts(data.districts.map((d) => d.name));
          }
          if (data?.indiaLocations) {
            setIndiaLocations(data.indiaLocations);
          }
        },
      )
      .catch(() => {});
  }, []);

  const loadServices = useCallback(
    async (opts?: { searchOverride?: string; signal?: AbortSignal }) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const qs = new URLSearchParams();
        if (categorySlug !== 'all') qs.set('category', categorySlug);
        const query = (opts?.searchOverride ?? search).trim();
        if (query) qs.set('search', query);
        if (selectedDistrict && selectedDistrict !== 'all') {
          qs.set('district', selectedDistrict);
          if (onlySelectedDistrict) {
            qs.set('strictDistrict', 'true');
          }
        }
        if (coords) {
          qs.set('lat', String(coords.lat));
          qs.set('lng', String(coords.lng));
        }
        const res = await fetch(`/api/public/services?${qs.toString()}`, {
          cache: 'no-store',
          signal: opts?.signal,
        });
        if (!res.ok) throw new Error('Could not load services right now.');
        const data = (await res.json()) as {
          services: ServiceListing[];
          fallbackUsed?: boolean;
          matchedLocalCount?: number;
        };
        setServices(data.services ?? []);
        setFallbackUsed(Boolean(data.fallbackUsed));
        setMatchedLocalCount(data.matchedLocalCount ?? 0);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setErrorMsg('Unable to load nearby services. Please retry.');
      } finally {
        setLoading(false);
      }
    },
    [categorySlug, coords, onlySelectedDistrict, search, selectedDistrict],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      loadServices({ signal: controller.signal }).catch(() => {});
    }, 150);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [categorySlug, coords, onlySelectedDistrict, selectedDistrict, loadServices]);

  useEffect(() => {
    if (viewMode !== 'map') {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersLayerRef.current = null;
      }
      return;
    }
    if (!mapContainerRef.current) return;
    if (!mapRef.current) {
      const center: [number, number] = coords
        ? [coords.lat, coords.lng]
        : [13.5, 76.8];
      mapRef.current = L.map(mapContainerRef.current).setView(center, coords ? 9 : 7);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapRef.current);
      markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
    }
    const layer = markersLayerRef.current;
    if (layer) {
      layer.clearLayers();
      for (const s of services) {
        if (!Number.isFinite(s.latitude) || !Number.isFinite(s.longitude)) continue;
        const marker = L.circleMarker([s.latitude, s.longitude], {
          radius: 9,
          fillColor: '#218C52',
          color: '#145C38',
          weight: 2,
          fillOpacity: 0.9,
        });
        marker.bindPopup(buildSafePopupNode(s));
        marker.addTo(layer);
      }
      if (coords) {
        const youLabel = document.createElement('strong');
        youLabel.textContent = 'Your Location';
        L.circleMarker([coords.lat, coords.lng], {
          radius: 7,
          fillColor: '#2563EB',
          color: '#FFFFFF',
          weight: 2,
          fillOpacity: 1,
        })
          .bindPopup(youLabel)
          .addTo(layer);
      }
    }
  }, [viewMode, services, coords]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      showToast('Location services are not available on this device.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast('Location updated. Distances calculated.', 'success');
      },
      () => {
        showToast('Location permission denied. Showing all approved listings.', 'info');
      },
    );
  };

  const handleSendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryTarget || enquiryMsg.trim().length < 5) return;
    setSendingEnquiry(true);
    try {
      const res = await authFetch('/api/farmer/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          listingId: enquiryTarget.id,
          message: enquiryMsg.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not send enquiry.');
      showToast('Enquiry sent to the service provider.', 'success');
      setEnquiryTarget(null);
      setEnquiryMsg('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send enquiry.', 'error');
    } finally {
      setSendingEnquiry(false);
    }
  };

  const handleSendReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSendingReview(true);
    try {
      const res = await authFetch('/api/farmer/reviews', {
        method: 'POST',
        body: JSON.stringify({
          listingId: reviewTarget.id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not submit review.');
      showToast('Thank you for rating this service.', 'success');
      setReviewTarget(null);
      setReviewComment('');
      setReviewRating(5);
      await loadServices();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit review.', 'error');
    } finally {
      setSendingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      {previewOnly && (
        <div className="bg-dm-light border border-dm-border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-dm-ink">
              Live Farmer Services Page View
            </p>
            <p className="text-xs text-dm-muted mt-0.5">
              This is exactly what farmers see in their Nearby Services page. Only approved and available listings appear here.
            </p>
          </div>
          {onBackToListings && (
            <button
              type="button"
              onClick={onBackToListings}
              className="min-h-[38px] px-3.5 py-1.5 bg-dm-surface border border-dm-border rounded-xl text-xs font-semibold text-dm-accent inline-flex items-center gap-1.5 cursor-pointer hover:bg-dm-bg"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to My Listings
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">
            {t('nearbyServices')}
          </h1>
          <p className="text-sm text-dm-muted mt-1">
            Approved agricultural shops, rentals, soil labs, and storage facilities published by DhartiMitr providers ({services.length} shown)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadServices()}
            className="min-h-[40px] px-3 py-2 bg-dm-surface border border-dm-border hover:bg-dm-light text-dm-ink rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            aria-label="Refresh services"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={requestLocation}
            className="min-h-[40px] px-3.5 py-2 bg-dm-surface border border-dm-border hover:bg-dm-light text-dm-accent rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
            Use My Location
          </button>
          <div className="inline-flex p-1 bg-dm-light rounded-xl border border-dm-border">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                viewMode === 'list' ? 'bg-dm-primary text-white' : 'text-dm-accent'
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                viewMode === 'map' ? 'bg-dm-primary text-white' : 'text-dm-accent'
              }`}
            >
              Map
            </button>
          </div>
        </div>
      </div>

      {/* All Karnataka vs All India Location Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Select service region"
          className="inline-flex p-1 bg-dm-light border border-dm-border rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={locationScope === 'karnataka'}
            onClick={() => {
              setLocationScope('karnataka');
              setSelectedDistrict(farmerDistrict || 'all');
              setOnlySelectedDistrict(false);
            }}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              locationScope === 'karnataka'
                ? 'bg-dm-primary text-white shadow-xs'
                : 'text-dm-accent hover:text-dm-ink'
            }`}
          >
            All Karnataka Locations ({districts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={locationScope === 'india'}
            onClick={() => {
              setLocationScope('india');
              setSelectedDistrict('all');
              setOnlySelectedDistrict(false);
            }}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              locationScope === 'india'
                ? 'bg-dm-primary text-white shadow-xs'
                : 'text-dm-accent hover:text-dm-ink'
            }`}
          >
            All India Locations ({indiaLocations.length})
          </button>
        </div>
        <span className="text-xs text-dm-muted">
          {locationScope === 'karnataka'
            ? 'Browse & filter Karnataka districts'
            : 'Browse & filter major agricultural hubs across India'}
        </span>
      </div>

      {/* Filters */}
      <div className="bg-dm-surface border border-dm-border rounded-2xl p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-dm-muted absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadServices()}
              placeholder="Search shops or services..."
              className="w-full min-h-[42px] pl-9 pr-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted"
            />
          </div>
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            aria-label="Filter by category"
            className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink"
          >
            <option value="all">All {categories.length || 9} Categories</option>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.nameEn}
              </option>
            ))}
          </select>
          <select
            value={selectedDistrict}
            onChange={(e) => {
              const next = e.target.value;
              setSelectedDistrict(next);
              if (next === 'all') setOnlySelectedDistrict(false);
            }}
            aria-label="Filter by farmer location"
            className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink"
          >
            <option value="all">
              {locationScope === 'karnataka'
                ? 'All Karnataka Locations'
                : 'All India Locations'}
            </option>
            {locationScope === 'karnataka'
              ? districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                    {farmerDistrict && d === farmerDistrict ? ' (My Location)' : ''}
                  </option>
                ))
              : indiaLocations.map((loc) => (
                  <option key={`${loc.name}-${loc.state || ''}`} value={loc.name}>
                    {loc.name}
                    {loc.state ? `, ${loc.state}` : ''}
                  </option>
                ))}
          </select>
          <button
            type="button"
            onClick={() => loadServices()}
            className="min-h-[42px] bg-dm-primary hover:bg-dm-dark text-white font-semibold text-sm rounded-xl cursor-pointer"
          >
            Search Services
          </button>
        </div>

        {selectedDistrict !== 'all' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-dm-muted">
            <label className="inline-flex items-center gap-2 cursor-pointer text-dm-ink font-medium">
              <input
                type="checkbox"
                checked={onlySelectedDistrict}
                onChange={(e) => setOnlySelectedDistrict(e.target.checked)}
                className="rounded border-dm-border text-dm-accent"
              />
              <span>Only show providers inside {selectedDistrict}</span>
            </label>
            <span>
              {onlySelectedDistrict
                ? `Showing exact ${selectedDistrict} matches`
                : `Prioritizing ${selectedDistrict} first (${matchedLocalCount} local), then nearest`}
            </span>
          </div>
        )}
      </div>

      {fallbackUsed && selectedDistrict !== 'all' && !loading && (
        <div className="bg-dm-light border border-dm-border rounded-2xl px-4 py-3 text-xs text-dm-ink flex flex-wrap items-center justify-between gap-2">
          <span>
            No matching{' '}
            <strong>
              {categorySlug === 'all'
                ? 'services'
                : categories.find((c) => c.slug === categorySlug)?.nameEn || categorySlug}
            </strong>{' '}
            in <strong>{selectedDistrict}</strong> yet — showing the nearest approved providers sorted by distance.
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedDistrict('all');
              setOnlySelectedDistrict(false);
            }}
            className="font-semibold text-dm-accent hover:underline cursor-pointer shrink-0"
          >
            View all districts
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-dm-danger-bg border border-dm-danger-border rounded-2xl p-4 text-sm text-dm-danger-text flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => loadServices()}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {viewMode === 'map' && (
        <div
          ref={mapContainerRef}
          className="w-full h-[420px] rounded-2xl border border-dm-border overflow-hidden bg-dm-light"
        />
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-dm-muted">Loading services...</div>
      ) : services.length === 0 ? (
        <div className="bg-dm-surface border border-dm-border rounded-2xl p-10 text-center">
          <MapPin className="w-9 h-9 text-dm-accent-soft mx-auto mb-2" aria-hidden="true" />
          <p className="font-semibold text-dm-ink">No matching service listings found</p>
          <p className="text-sm text-dm-muted mt-1 max-w-md mx-auto">
            Try switching the category filter back to All Categories or clearing the search term.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {services.map((s) => (
            <div
              key={s.id}
              className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/7] w-full overflow-hidden border-b border-dm-border bg-dm-light">
                  <ServiceVisual
                    categorySlug={s.categorySlug}
                    imageUrl={s.imageUrl}
                    alt={s.serviceName}
                  />
                </div>
                <div className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-dm-accent-soft">
                        {s.categoryName} ·{' '}
                        {s.verificationStatus === 'verified' ? 'Verified Business' : 'Approved Listing'}
                      </p>
                      <h2 className="text-lg font-bold text-dm-ink mt-0.5">{s.serviceName}</h2>
                      <p className="text-xs text-dm-muted">
                        {s.businessName} · {s.district}
                        {s.isLocalDistrict ? ' · In your district' : ''}
                        {s.distanceKm !== null && s.distanceKm !== undefined
                          ? ` · ${s.distanceKm} km away`
                          : ''}
                      </p>
                    </div>
                    {(s.reviewCount ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-dm-ink font-mono tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                        {s.avgRating} ({s.reviewCount})
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-dm-muted leading-relaxed">{s.description}</p>
                  <div className="space-y-1 text-xs text-dm-muted pt-1">
                    {s.address && (
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-dm-accent-soft" aria-hidden="true" />
                        <span>{s.address}</span>
                      </p>
                    )}
                    {s.availableProducts && (
                      <p className="flex items-start gap-1.5">
                        <Package className="w-3.5 h-3.5 mt-0.5 shrink-0 text-dm-accent-soft" aria-hidden="true" />
                        <span>{s.availableProducts}</span>
                      </p>
                    )}
                    {s.workingHours && (
                      <p className="flex items-start gap-1.5">
                        <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-dm-accent-soft" aria-hidden="true" />
                        <span>{s.workingHours}</span>
                      </p>
                    )}
                  </div>
                  {s.pricingInfo && (
                    <p className="text-xs text-dm-accent font-semibold pt-1">
                      Pricing: {s.pricingInfo}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-dm-border flex flex-wrap items-center justify-between gap-2 bg-dm-bg/40">
                <a
                  href={`tel:${s.contactNumber}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-dm-ink hover:text-dm-accent-soft"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  {s.contactNumber}
                </a>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://www.openstreetmap.org/directions?to=${s.latitude},${s.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-dm-border rounded-lg text-dm-muted hover:text-dm-ink bg-dm-surface"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    Directions
                  </a>
                  {!previewOnly && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewTarget(s);
                          setReviewRating(5);
                          setReviewComment('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-dm-border rounded-lg text-dm-ink hover:bg-dm-light bg-dm-surface cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        Rate
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnquiryTarget(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-dm-primary hover:bg-dm-dark text-white rounded-lg cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        Enquire
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {enquiryTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-dm-surface border border-dm-border rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-lg text-dm-ink">Send Enquiry</h3>
              <button
                type="button"
                onClick={() => setEnquiryTarget(null)}
                className="p-1 text-dm-muted cursor-pointer"
                aria-label="Close enquiry dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-dm-muted mb-4">
              To: <strong className="text-dm-ink">{enquiryTarget.serviceName}</strong>
            </p>
            <form onSubmit={handleSendEnquiry} className="space-y-4">
              <textarea
                rows={4}
                required
                minLength={5}
                value={enquiryMsg}
                onChange={(e) => setEnquiryMsg(e.target.value)}
                placeholder="Ask about availability, pricing, delivery, or booking dates..."
                className="w-full p-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted"
              />
              <button
                type="submit"
                disabled={sendingEnquiry}
                className="w-full min-h-[44px] bg-dm-primary hover:bg-dm-dark text-white rounded-xl font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {sendingEnquiry ? 'Sending...' : 'Send Enquiry'}
              </button>
            </form>
          </div>
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-dm-surface border border-dm-border rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-lg text-dm-ink">Rate Service</h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1 text-dm-muted cursor-pointer"
                aria-label="Close rating dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-dm-muted mb-4">
              Service: <strong className="text-dm-ink">{reviewTarget.serviceName}</strong>
            </p>
            <form onSubmit={handleSendReview} className="space-y-4">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1.5 cursor-pointer"
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= reviewRating
                          ? 'fill-[#D97706] text-[#D97706]'
                          : 'text-dm-border'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-sm font-semibold text-dm-ink ml-1">{reviewRating}/5</span>
              </div>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this shop or service (optional)..."
                className="w-full p-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted"
              />
              <button
                type="submit"
                disabled={sendingReview}
                className="w-full min-h-[44px] bg-dm-primary hover:bg-dm-dark text-white rounded-xl font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {sendingReview ? 'Submitting...' : 'Submit Rating'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
