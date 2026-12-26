import React, { useState } from 'react';
import {
  ScanLine,
  TrendingUp,
  Landmark,
  Calculator,
  MapPin,
  CloudSun,
  Sprout,
  MessageSquare,
  Plus,
  Trash2,
  Droplets,
  CloudRain,
  Wind,
  ArrowRight,
  X,
} from 'lucide-react';
import { CropVisual } from '../../components/common/CropVisual.tsx';
import { ErrorBanner } from '../../components/common/States.tsx';
import { WeatherConditionIcon, WeatherSkyCard } from '../../components/common/WeatherSkyCard.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type { FarmerTab } from '../../layouts/FarmerLayout.tsx';
import type {
  Article,
  Crop,
  CropScan,
  Farm,
  MarketPrice,
  Scheme,
  WeatherData,
} from '../../types/dartimitr.ts';
import { formatCurrency, formatDate } from '../../utils/format.ts';
import { getCropDisplayName } from '../../utils/i18n.ts';

interface FarmerHomeProps {
  crops: Crop[];
  farms: Farm[];
  scans: CropScan[];
  prices: MarketPrice[];
  schemes: Scheme[];
  savedSchemeIds: number[];
  articles: Article[];
  weather: WeatherData | null;
  weatherError: string | null;
  onRetryWeather: () => void;
  onNavigate: (tab: FarmerTab) => void;
  onFarmsChanged: () => Promise<void>;
}

export function FarmerHome({
  crops,
  farms,
  scans,
  prices,
  schemes,
  savedSchemeIds,
  articles,
  weather,
  weatherError,
  onRetryWeather,
  onNavigate,
  onFarmsChanged,
}: FarmerHomeProps) {
  const { appUser } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [farmModalOpen, setFarmModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [district, setDistrict] = useState(appUser?.district || 'Bengaluru Rural');
  const [landArea, setLandArea] = useState('2');
  const [areaUnit, setAreaUnit] = useState<'acre' | 'hectare'>('acre');
  const [cropId, setCropId] = useState<number>(crops[0]?.id ?? 1);
  const [cropSeason, setCropSeason] = useState<'Kharif' | 'Rabi' | 'Zaid' | 'Perennial'>('Kharif');
  const [plantingDate, setPlantingDate] = useState('');
  const [saving, setSaving] = useState(false);

  const quickActions: Array<{
    id: FarmerTab;
    label: string;
    desc: string;
    icon: React.ReactNode;
    accent?: boolean;
  }> = [
    {
      id: 'scan',
      label: t('aiCropScan'),
      desc: 'Detect leaf diseases',
      icon: <ScanLine className="w-5 h-5" />,
      accent: true,
    },
    {
      id: 'market',
      label: t('marketPrices'),
      desc: 'Compare mandi rates',
      icon: <TrendingUp className="w-5 h-5" />,
    },
    {
      id: 'schemes',
      label: t('schemes'),
      desc: 'Central & Karnataka',
      icon: <Landmark className="w-5 h-5" />,
    },
    {
      id: 'calculator',
      label: t('profitCalc'),
      desc: 'Expenses & ROI',
      icon: <Calculator className="w-5 h-5" />,
    },
    {
      id: 'services',
      label: t('nearbyServices'),
      desc: 'Shops, labs & rentals',
      icon: <MapPin className="w-5 h-5" />,
    },
    {
      id: 'weather',
      label: t('weatherForecast'),
      desc: '5-day crop advisory',
      icon: <CloudSun className="w-5 h-5" />,
    },
    {
      id: 'crops',
      label: t('cropInfo'),
      desc: 'Six supported crops',
      icon: <Sprout className="w-5 h-5" />,
    },
    {
      id: 'assistant',
      label: t('aiAssistant'),
      desc: 'EN · ಕನ್ನಡ · हिन्दी',
      icon: <MessageSquare className="w-5 h-5" />,
    },
  ];

  const latestPrices = prices.slice(0, 6);
  const savedSchemes = schemes.filter((s) => savedSchemeIds.includes(s.id));

  const handleAddFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericArea = Number(landArea);
    if (!Number.isFinite(numericArea) || numericArea <= 0) {
      showToast('Enter a valid positive land area.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch('/api/farmer/farms', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim() || district,
          district,
          landArea: numericArea,
          areaUnit,
          cropId: cropId || crops[0]?.id,
          cropSeason,
          plantingDate,
        }),
      });
      if (!res.ok) throw new Error('Failed to add farm.');
      showToast('Farm added successfully.', 'success');
      setFarmModalOpen(false);
      setName('');
      setLocation('');
      setPlantingDate('');
      await onFarmsChanged();
    } catch {
      showToast('Could not save your farm right now.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFarm = async (id: number) => {
    try {
      const res = await authFetch(`/api/farmer/farms/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      showToast('Farm removed.', 'info');
      await onFarmsChanged();
    } catch {
      showToast('Unable to remove farm.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Greeting + Live Weather Overview */}
      <section className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 bg-dm-surface border border-dm-border rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-sm text-dm-muted">
              {t('greeting')} · {appUser?.district || 'Karnataka'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink mt-1">
              {appUser?.fullName || 'Farmer'}
            </h1>
            <p className="text-sm text-dm-muted mt-2 leading-relaxed">
              Manage your six-crop farms, scan leaves for disease, and plan daily irrigation with live weather guidance.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="min-h-[44px] px-5 py-2.5 bg-dm-primary hover:bg-dm-dark text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ScanLine className="w-4 h-4" aria-hidden="true" />
              {t('aiCropScan')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="min-h-[44px] px-5 py-2.5 bg-dm-light hover:bg-[#D6ECDC] text-dm-accent text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              {t('aiAssistant')}
            </button>
          </div>
        </div>

        <WeatherSkyCard
          condition={weather?.current.condition}
          rainProbability={weather?.current.rainProbability}
          className="lg:col-span-7 p-6"
        >
          {weatherError ? (
            <ErrorBanner message={weatherError} onRetry={onRetryWeather} />
          ) : !weather ? (
            <div className="animate-pulse space-y-4">
              <div className="h-5 w-40 bg-white/20 rounded" />
              <div className="h-10 w-32 bg-white/25 rounded" />
              <div className="h-4 w-3/4 bg-white/20 rounded" />
            </div>
          ) : (
            <div className="flex flex-col justify-between h-full">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-sky-50/95 drop-shadow-xs">
                    {t('weatherOverview')} · {weather.location} · {t('liveWeather')}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-white/18 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
                      <WeatherConditionIcon
                        condition={weather.current.condition}
                        className="w-6 h-6 text-amber-100 drop-shadow-sm"
                      />
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="text-4xl sm:text-5xl font-bold font-mono tabular-nums drop-shadow-sm">
                        {Math.round(weather.current.temperature)}°C
                      </span>
                      <span className="text-base text-sky-50 font-medium drop-shadow-xs">
                        {weather.current.condition}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('weather')}
                  className="text-xs font-semibold text-white bg-white/16 hover:bg-white/26 backdrop-blur-xs border border-white/25 px-3 py-1.5 rounded-lg inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                >
                  5-Day Forecast <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 pt-4 border-t border-white/25 text-sm">
                <div className="flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-sky-100 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] text-sky-100/85">{t('humidity')}</p>
                    <p className="font-mono font-semibold tabular-nums drop-shadow-xs">{weather.current.humidity}%</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <CloudRain className="w-4 h-4 text-sky-100 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] text-sky-100/85">{t('rainChance')}</p>
                    <p className="font-mono font-semibold tabular-nums drop-shadow-xs">{weather.current.rainProbability}%</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Wind className="w-4 h-4 text-sky-100 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] text-sky-100/85">{t('wind')}</p>
                    <p className="font-mono font-semibold tabular-nums drop-shadow-xs">{weather.current.windSpeed} km/h</p>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-sm text-sky-50 leading-snug drop-shadow-xs">
                <span className="font-semibold text-white">Today&apos;s advice:</span>{' '}
                {weather.advisory.headline}. {weather.advisory.recommendations[0]}
              </p>
            </div>
          )}
        </WeatherSkyCard>
      </section>

      {/* 8 Farmer Quick Actions */}
      <section>
        <h2 className="text-lg font-bold text-dm-ink mb-4">{t('quickActions')}</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {quickActions.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onNavigate(act.id)}
              className={`group text-left p-4 rounded-2xl border transition-colors min-h-[104px] flex flex-col justify-between cursor-pointer ${
                act.accent
                  ? 'bg-dm-primary border-dm-accent-soft text-white hover:bg-dm-dark'
                  : 'bg-dm-surface border-dm-border text-dm-ink hover:bg-dm-light/60'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  act.accent ? 'bg-white/15 text-white' : 'bg-dm-light text-dm-accent-soft'
                }`}
              >
                {act.icon}
              </div>
              <div className="mt-3">
                <p className="font-semibold text-sm leading-tight">{act.label}</p>
                <p
                  className={`text-xs mt-0.5 ${
                    act.accent ? 'text-[#EAF6EE]' : 'text-dm-muted'
                  }`}
                >
                  {act.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* My Farms + Recent Crop Scans */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-dm-ink">{t('myFarms')}</h2>
            <button
              type="button"
              onClick={() => {
                setCropId(crops[0]?.id ?? 1);
                setFarmModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-dm-primary hover:bg-dm-dark text-white rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {t('addFarm')}
            </button>
          </div>

          {farms.length === 0 ? (
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-6 text-center">
              <Sprout className="w-8 h-8 text-dm-accent-soft mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-dm-ink">No farms registered yet</p>
              <p className="text-xs text-dm-muted mt-1">
                Add your plots to track crop seasons, area, and planting dates.
              </p>
            </div>
          ) : (
            <div className="bg-dm-surface border border-dm-border rounded-2xl divide-y divide-dm-border">
              {farms.map((f) => (
                <div key={f.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-dm-ink truncate">{f.name}</p>
                    <p className="text-xs text-dm-muted mt-0.5">
                      {f.cropName} · {f.landArea} {f.areaUnit} · {f.cropSeason} · {f.district}
                    </p>
                    {f.plantingDate && (
                      <p className="text-[11px] text-dm-muted mt-0.5">
                        Planted {formatDate(f.plantingDate)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteFarm(f.id)}
                    className="p-2 text-dm-muted hover:text-[#DC2626] rounded-lg hover:bg-dm-danger-bg shrink-0 cursor-pointer"
                    aria-label={`Remove ${f.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-dm-ink">{t('recentScans')}</h2>
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="text-xs font-semibold text-dm-accent-soft hover:text-dm-accent cursor-pointer"
            >
              View all
            </button>
          </div>
          {scans.length === 0 ? (
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-6 text-center">
              <ScanLine className="w-8 h-8 text-dm-accent-soft mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-dm-ink">No crop scans yet</p>
              <p className="text-xs text-dm-muted mt-1">
                Upload a leaf photo to detect diseases across the six supported crops.
              </p>
            </div>
          ) : (
            <div className="bg-dm-surface border border-dm-border rounded-2xl divide-y divide-dm-border">
              {scans.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onNavigate('scan')}
                  className="w-full p-4 flex items-center gap-3 text-left hover:bg-dm-bg transition-colors cursor-pointer"
                >
                  {s.imageData ? (
                    <img
                      src={s.imageData}
                      alt={s.detectedCropName || 'Crop scan'}
                      className="w-12 h-12 rounded-xl object-cover border border-dm-border shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-dm-light flex items-center justify-center text-dm-accent-soft shrink-0">
                      <ScanLine className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-dm-ink truncate">
                      {s.detectedCropName || 'Unidentified'} — {s.diseaseName || s.status}
                    </p>
                    <p className="text-xs text-dm-muted mt-0.5 tabular-nums">
                      {Math.round(s.confidence * 100)}% confidence · {formatDate(s.createdAt)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Six Supported Crops Visual Showcase */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-dm-ink">
            {crops.length > 0 ? `${crops.length} Supported Crops` : 'Supported Crops'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('crops')}
            className="text-xs font-semibold text-dm-accent-soft hover:text-dm-accent cursor-pointer"
          >
            Crop Guides
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {crops.map((crop) => (
            <button
              key={crop.id}
              type="button"
              onClick={() => onNavigate('crops')}
              className="group bg-dm-surface border border-dm-border rounded-2xl overflow-hidden text-left hover:border-dm-accent-soft transition-colors cursor-pointer"
            >
              <CropVisual
                slug={crop.slug}
                name={crop.nameEn}
                imageUrl={crop.imageUrl}
                className="aspect-[4/3]"
              />
              <div className="p-3">
                <p className="text-sm font-semibold text-dm-ink truncate">
                  {getCropDisplayName(crop, language)}
                </p>
                <p className="text-[11px] text-dm-muted truncate mt-0.5">
                  {crop.idealSeason}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Latest Market Prices + Saved Schemes + Tips */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-dm-border flex items-center justify-between gap-2">
            <div>
              {prices.some((p) => p.sourceType === 'live') ? (
                <>
                  <h2 className="text-base font-bold text-dm-ink">
                    Harvest Price Pulse — Live Mandi Desk
                  </h2>
                  <p className="text-xs text-dm-accent font-medium">
                    Verified daily APMC rates synced from AGMARKNET (data.gov.in)
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-base font-bold text-dm-ink">Latest Market Prices</h2>
                  <p className="text-xs text-[#D97706] font-medium">
                    {t('sampleData')} — for reference until live feed is connected
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="text-xs font-semibold text-dm-accent-soft hover:text-dm-accent whitespace-nowrap cursor-pointer"
            >
              Compare All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-dm-bg text-xs text-dm-muted">
                <tr>
                  <th className="text-left px-5 py-2.5 font-semibold">Crop</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Mandi</th>
                  <th className="text-right px-5 py-2.5 font-semibold">Modal / Qtl</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dm-border">
                {latestPrices.map((p) => (
                  <tr key={p.id} className="hover:bg-dm-bg">
                    <td className="px-5 py-3 font-medium text-dm-ink whitespace-nowrap">
                      {p.cropName}
                    </td>
                    <td className="px-4 py-3 text-dm-muted whitespace-nowrap">
                      {p.mandiName}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold text-dm-accent tabular-nums whitespace-nowrap">
                      {formatCurrency(p.modalPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {savedSchemes.length > 0 && (
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-dm-ink">{t('savedSchemes')}</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('schemes')}
                  className="text-xs font-semibold text-dm-accent-soft cursor-pointer"
                >
                  All Schemes
                </button>
              </div>
              <div className="space-y-2">
                {savedSchemes.slice(0, 3).map((s) => (
                  <div key={s.id} className="text-sm text-dm-ink py-1.5 border-b last:border-0 border-dm-border">
                    <p className="font-medium truncate">{s.name}</p>
                    <p className="text-xs text-dm-muted capitalize">{s.scope} scheme</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-dm-surface border border-dm-border rounded-2xl p-5">
            <h2 className="text-base font-bold text-dm-ink mb-3">{t('farmingTips')}</h2>
            <div className="space-y-3">
              {articles.slice(0, 3).map((a) => (
                <div key={a.id} className="pb-3 border-b last:border-0 last:pb-0 border-dm-border">
                  <p className="text-xs font-semibold text-dm-accent-soft capitalize">
                    {a.category} · {a.cropSlug}
                  </p>
                  <p className="text-sm font-semibold text-dm-ink mt-0.5">{a.title}</p>
                  <p className="text-xs text-dm-muted mt-1 leading-relaxed">{a.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Add Farm Modal */}
      {farmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-dm-surface border border-dm-border rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-dm-ink">{t('addFarm')}</h3>
              <button
                type="button"
                onClick={() => setFarmModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-dm-bg text-dm-muted cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddFarm} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Farm Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., East Borewell Plot"
                  className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Village / Location *</label>
                  <input
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Village name"
                    className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">District</label>
                  <input
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Land Area *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={landArea}
                    onChange={(e) => setLandArea(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Unit</label>
                  <select
                    value={areaUnit}
                    onChange={(e) => setAreaUnit(e.target.value as 'acre' | 'hectare')}
                    className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm bg-dm-surface"
                  >
                    <option value="acre">Acre</option>
                    <option value="hectare">Hectare</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Selected Crop *</label>
                  <select
                    value={cropId}
                    onChange={(e) => setCropId(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm bg-dm-surface"
                  >
                    {crops.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Season</label>
                  <select
                    value={cropSeason}
                    onChange={(e) =>
                      setCropSeason(e.target.value as 'Kharif' | 'Rabi' | 'Zaid' | 'Perennial')
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm bg-dm-surface"
                  >
                    <option value="Kharif">Kharif</option>
                    <option value="Rabi">Rabi</option>
                    <option value="Zaid">Zaid</option>
                    <option value="Perennial">Perennial</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Planting Date (Optional)</label>
                <input
                  type="date"
                  value={plantingDate}
                  onChange={(e) => setPlantingDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 border border-dm-border rounded-xl text-sm"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFarmModalOpen(false)}
                  className="flex-1 min-h-[44px] border border-dm-border rounded-xl text-sm font-semibold text-dm-muted cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[44px] bg-dm-primary hover:bg-dm-dark text-white rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
