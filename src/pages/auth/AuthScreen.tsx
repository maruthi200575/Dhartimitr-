import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  CloudSun,
  Droplets,
  Landmark,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  Quote,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Star,
  Store,
  TrendingUp,
  Upload,
  Wind,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrandMark } from '../../components/common/BrandMark.tsx';
import { CropVisual } from '../../components/common/CropVisual.tsx';
import { ServiceVisual } from '../../components/common/ServiceVisual.tsx';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher.tsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.tsx';
import { PWAInstallButton } from '../../components/common/PWAInstallButton.tsx';
import { WeatherConditionIcon, WeatherSkyCard } from '../../components/common/WeatherSkyCard.tsx';
import { LoginRequiredModal } from '../../components/auth/LoginRequiredModal.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useTheme } from '../../contexts/ThemeContext.tsx';
import { getCropDisplayName, getCropShortName } from '../../utils/i18n.ts';
import { formatCurrency } from '../../utils/format.ts';
import type {
  Crop,
  FarmerStory,
  MarketPrice,
  PublicPageSettings,
  Scheme,
  ServiceListing,
  WeatherData,
} from '../../types/dartimitr.ts';

const HERO_IMG = '/src/assets/images/hero_dartimitr_farm_1798057151220.jpg';
const SAMPLE_TOMATO_IMG = '/src/assets/images/crop_tomato_vine_1798057152215.jpg';
const SAMPLE_RICE_IMG = '/src/assets/images/crop_rice_paddy_1798057153394.jpg';
const SAMPLE_MAIZE_IMG = '/src/assets/images/crop_maize_stalk_1798057152826.jpg';
const SAMPLE_RAGI_IMG = '/src/assets/images/crop_ragi_millet_1798057152879.jpg';

const DEFAULT_SETTINGS: PublicPageSettings = {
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
};

const CROP_TAG_KEYS: Record<string, string[]> = {
  rice: ['tagRice1', 'tagRice2', 'tagRice3', 'tagRice4'],
  tomato: ['tagTomato1', 'tagTomato2', 'tagTomato3', 'tagTomato4'],
  maize: ['tagMaize1', 'tagMaize2', 'tagMaize3', 'tagMaize4'],
  cotton: ['tagCotton1', 'tagCotton2', 'tagCotton3', 'tagCotton4'],
  ragi: ['tagRagi1', 'tagRagi2', 'tagRagi3', 'tagRagi4'],
  sugarcane: ['tagSugarcane1', 'tagSugarcane2', 'tagSugarcane3', 'tagSugarcane4'],
};

const CROP_COMMON_DISEASES: Record<string, string> = {
  rice: 'Rice Blast · Brown Spot',
  tomato: 'Early Blight · Leaf Curl',
  maize: 'Leaf Blight · Maize Rust',
  cotton: 'Leaf Curl · Boll Rot',
  ragi: 'Blast Disease · Wilt',
  sugarcane: 'Red Rot · Leaf Spot',
};

interface AuthScreenProps {
  onGoLogin: () => void;
  onGoSignup: (defaultRole?: 'farmer' | 'provider') => void;
}

export function AuthScreen({ onGoLogin, onGoSignup }: AuthScreenProps) {
  const { language, t } = useLanguage();
  const { isDark } = useTheme();
  const [loginPopupOpen, setLoginPopupOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState<PublicPageSettings>(DEFAULT_SETTINGS);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [stories, setStories] = useState<FarmerStory[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const requireLogin = () => {
    setMobileMenuOpen(false);
    setLoginPopupOpen(true);
  };

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [setRes, cRes, pRes, sRes, svcRes, stRes, wRes] = await Promise.all([
          fetch('/api/public/settings', { cache: 'no-store' }),
          fetch('/api/public/crops', { cache: 'no-store' }),
          fetch('/api/public/market-prices', { cache: 'no-store' }),
          fetch('/api/public/schemes', { cache: 'no-store' }),
          fetch('/api/public/services', { cache: 'no-store' }),
          fetch('/api/public/stories', { cache: 'no-store' }),
          fetch('/api/public/weather?district=Bengaluru%20Rural'),
        ]);
        if (setRes.ok) {
          setSettings(((await setRes.json()) as { settings: PublicPageSettings }).settings);
        }
        if (cRes.ok) setCrops(((await cRes.json()) as { crops: Crop[] }).crops);
        if (pRes.ok) setPrices(((await pRes.json()) as { prices: MarketPrice[] }).prices);
        if (sRes.ok) setSchemes(((await sRes.json()) as { schemes: Scheme[] }).schemes);
        if (svcRes.ok) setServices(((await svcRes.json()) as { services: ServiceListing[] }).services);
        if (stRes.ok) setStories(((await stRes.json()) as { stories: FarmerStory[] }).stories);
        if (wRes.ok) {
          setWeather((await wRes.json()) as WeatherData);
        } else {
          setWeatherError('Live weather temporarily unavailable.');
        }
      } catch {
        setWeatherError('Unable to load live preview data right now.');
      }
    };
    loadAll();
  }, []);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasLivePrices = useMemo(
    () => prices.some((p) => p.sourceType === 'live'),
    [prices],
  );

  // Deduplicate latest row per crop for concise read-only preview table
  const previewPrices = useMemo(() => {
    const seen = new Set<string>();
    const out: MarketPrice[] = [];
    for (const p of prices) {
      if (!seen.has(p.cropSlug)) {
        seen.add(p.cropSlug);
        out.push(p);
      }
    }
    return out.slice(0, 6);
  }, [prices]);

  // Compute Weekly Price Trend directly from DB rows
  const trendData = useMemo(() => {
    const byDate = new Map<string, Record<string, number | string>>();
    for (const p of prices) {
      const key = p.priceDate;
      const entry = byDate.get(key) ?? { date: key.slice(5) };
      if (p.cropSlug === 'rice' || p.cropSlug === 'tomato' || p.cropSlug === 'maize') {
        entry[p.cropSlug] = p.modalPrice;
      }
      byDate.set(key, entry);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([, val]) => val);
  }, [prices]);

  const navLinks = [
    { id: 'home', label: t('navHome'), show: true },
    { id: 'crops', label: t('navCrops'), show: settings.showCrops },
    { id: 'scan', label: t('navAiScan'), show: settings.showAiScan },
    { id: 'market', label: t('navMandi'), show: settings.showMarketPrices },
    { id: 'weather', label: t('navWeather'), show: settings.showWeather },
    { id: 'services', label: t('navServices'), show: settings.showServices },
    { id: 'schemes', label: t('navSchemes'), show: settings.showSchemes },
  ].filter((l) => l.show);

  if (!settings.publicAccessEnabled) {
    return (
      <div className="min-h-screen bg-dm-bg flex flex-col">
        <header className="bg-dm-surface border-b border-dm-border px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandMark compact />
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-dm-surface border border-dm-border rounded-3xl p-8 max-w-md text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-dm-accent mx-auto" aria-hidden="true" />
            <h1 className="font-editorial text-2xl font-bold text-dm-ink-card">
              {t('publicClosedTitle')}
            </h1>
            <p className="text-sm text-dm-muted">{t('publicClosedDesc')}</p>
            <button
              type="button"
              onClick={onGoLogin}
              className="min-h-[44px] px-6 bg-dm-dark hover:bg-dm-dark-hover text-white text-sm font-semibold rounded-xl cursor-pointer"
            >
              {t('login')}
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div id="home" className="min-h-screen bg-dm-bg text-dm-ink-card flex flex-col">
      {settings.announcement.trim() && (
        <div className="bg-dm-dark text-white text-xs sm:text-sm py-2 px-4 text-center font-medium">
          {settings.announcement}
        </div>
      )}

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-dm-surface/95 backdrop-blur-md border-b border-dm-border-header">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => scrollTo('home')}
            className="cursor-pointer shrink-0 focus:outline-none"
          >
            <BrandMark compact />
          </button>

          <nav className="hidden xl:flex items-center gap-5 text-[13px] font-medium text-dm-ink-nav">
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="hover:text-dm-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <PWAInstallButton compact />
            <ThemeToggle />
            <LanguageSwitcher />
            <button
              type="button"
              onClick={onGoLogin}
              className="text-xs font-semibold text-[#2B3B2E] dark:text-[#ECE7DC] hover:text-dm-accent px-2.5 py-1.5 whitespace-nowrap cursor-pointer"
            >
              {t('login')}
            </button>
            {settings.allowPublicRegistration && (
              <button
                type="button"
                onClick={() => onGoSignup('farmer')}
                className="min-h-[36px] px-4 bg-dm-dark hover:bg-dm-dark-hover text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {t('register')}
              </button>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-lg text-dm-ink hover:bg-dm-bg-subtle cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-dm-surface border-t border-dm-border px-4 py-4 space-y-2 shadow-lg">
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="block w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-dm-ink hover:bg-dm-light cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-dm-border flex flex-wrap items-center gap-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGoLogin();
                }}
                className="flex-1 min-h-[40px] bg-dm-dark text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                {t('login')}
              </button>
              {settings.allowPublicRegistration && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGoSignup('farmer');
                  }}
                  className="flex-1 min-h-[40px] bg-dm-surface border border-dm-border text-dm-accent text-xs font-semibold rounded-xl cursor-pointer"
                >
                  {t('register')}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-12 space-y-12 sm:space-y-14">
        {/* HERO SECTION */}
        <section className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold text-dm-accent tracking-wide uppercase">
              Smart Farming, Better Tomorrow · DhartiMitr
            </p>
            <div className="hidden dark:block h-px w-16 dm-brass-rule" aria-hidden="true" />
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-dm-ink-deep">
              {t('heroTitle')}
            </h1>
            <p className="text-sm sm:text-base text-dm-muted-mid leading-relaxed max-w-xl">
              {t('heroSubtitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {settings.showCrops && (
                <button
                  type="button"
                  onClick={() => scrollTo('crops')}
                  className="min-h-[44px] px-5 bg-dm-dark hover:bg-dm-dark-hover text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{t('heroExploreCta')}</span>
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              {settings.showAiScan && (
                <button
                  type="button"
                  onClick={requireLogin}
                  className="min-h-[44px] px-5 bg-dm-surface hover:bg-dm-light text-dm-ink-card border border-dm-border-mid text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-dm-accent" aria-hidden="true" />
                  <span>{t('heroScanCta')}</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#3C4F40] font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-dm-accent-soft" aria-hidden="true" />
                {t('trustLanguages')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-dm-accent-soft" aria-hidden="true" />
                {t('trustMarket')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden aspect-[16/10] sm:aspect-[16/9.5] bg-dm-dark border border-dm-border shadow-sm">
              <img
                src={HERO_IMG}
                alt="Terraced green Indian farmland at dawn"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {/* 2 small farmers slowly walking along the sunlit curved rice terrace bund (lit naturally by sky cycle) */}
              <div
                className="pointer-events-none absolute left-[34%] top-[47%] dm-walkers-travel"
                aria-hidden="true"
              >
                <svg className="w-10 sm:w-12 h-auto" viewBox="0 0 46 32" fill="none">
                  {/* Soft contact shadows on the terrace bund */}
                  <ellipse cx="14" cy="27.5" rx="5.5" ry="1.6" fill="rgba(16,28,16,0.34)" />
                  <ellipse cx="32" cy="26.5" rx="5" ry="1.5" fill="rgba(16,28,16,0.32)" />

                  {/* Walker 1 (front) */}
                  <g className="dm-step-bob">
                    <circle cx="14" cy="8.5" r="2.1" fill="#2F231B" />
                    <path d="M11.6 11.4c0-1.1 1-1.7 2.4-1.7s2.4.6 2.4 1.7l.7 6.8h-6.2l.7-6.8z" fill="#8C3B2B" />
                    <path d="M12.2 11.2h3.6l-.6 6.9h-2.4z" fill="#E8DCC8" opacity="0.55" />
                    {/* Head basket */}
                    <ellipse cx="14" cy="6.1" rx="3.1" ry="1.1" fill="#7D5A36" />
                    <line x1="13" y1="18.2" x2="12.6" y2="26.6" stroke="#2D221A" strokeWidth="1.6" strokeLinecap="round" className="dm-leg-a" />
                    <line x1="15" y1="18.2" x2="15.4" y2="26.6" stroke="#2D221A" strokeWidth="1.6" strokeLinecap="round" className="dm-leg-b" />
                  </g>

                  {/* Walker 2 (following slightly behind) */}
                  <g className="dm-step-bob" style={{ animationDelay: '-0.28s' }}>
                    <circle cx="32" cy="7.8" r="1.95" fill="#2D2119" />
                    <path d="M29.8 10.6c0-1 .9-1.6 2.2-1.6s2.2.6 2.2 1.6l.6 6.4h-5.6l.6-6.4z" fill="#E2D9C8" />
                    <path d="M30.2 10.8h3.6l-.4 3.4h-2.8z" fill="#3D5A45" opacity="0.78" />
                    <line x1="31.1" y1="17" x2="30.7" y2="25.6" stroke="#2B2018" strokeWidth="1.5" strokeLinecap="round" className="dm-leg-b" />
                    <line x1="32.9" y1="17" x2="33.3" y2="25.6" stroke="#2B2018" strokeWidth="1.5" strokeLinecap="round" className="dm-leg-a" />
                  </g>
                </svg>
              </div>

              {/* Soft valley mist breathing gently along distant hills */}
              <div
                className="pointer-events-none absolute left-0 right-0 top-[21%] h-[13%] dm-mist-breathe"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 60%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.12) 55%, rgba(255,255,255,0) 80%)',
                }}
                aria-hidden="true"
              />

              {/* Moving translucent sky clouds */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[30%] overflow-hidden" aria-hidden="true">
                <div className="dm-cloud-pass-a absolute top-[12%] -left-[10%] w-40 sm:w-52 h-8 rounded-full bg-white/35 blur-md" />
                <div className="dm-cloud-pass-a absolute top-[20%] -left-[4%] w-24 sm:w-32 h-5 rounded-full bg-white/25 blur-sm" />
                <div className="dm-cloud-pass-b absolute top-[6%] -left-[12%] w-48 sm:w-64 h-10 rounded-full bg-white/30 blur-lg" />
                <div className="dm-cloud-pass-b absolute top-[28%] -left-[2%] w-28 sm:w-36 h-6 rounded-full bg-white/20 blur-md" />
              </div>

              {/* Sun arc across the sky during dawn, day & dusk */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <div
                  className="dm-sun-arc absolute left-[46%] top-[14%] w-12 h-12 sm:w-16 sm:h-16 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,253,230,0.98) 0%, rgba(255,214,112,0.82) 34%, rgba(255,158,64,0.28) 65%, rgba(255,158,64,0) 100%)',
                  }}
                />
                {/* Soft crescent moon during night */}
                <div className="dm-moon-arc absolute left-[46%] top-[13%] w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#F5F2DF] shadow-[0_0_22px_rgba(235,240,255,0.6)]">
                  <div className="absolute -top-0.5 left-2 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#132145]/95" />
                </div>
              </div>

              {/* Opacity-only sky lighting washes (silky-smooth 60fps in Chrome & Appilix WebView) */}
              <div
                className="pointer-events-none absolute inset-0 dm-day-wash"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(135,206,250,0.24) 0%, rgba(255,248,220,0.10) 40%, rgba(255,250,235,0.03) 100%)',
                }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-0 dm-dusk-wash"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,126,70,0.34) 0%, rgba(220,104,55,0.18) 38%, rgba(42,24,38,0.24) 100%)',
                }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-0 dm-night-wash"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11,22,52,0.70) 0%, rgba(16,30,62,0.56) 42%, rgba(8,16,34,0.58) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Subtle night stars in upper sky */}
              <svg
                className="pointer-events-none absolute inset-x-0 top-0 w-full h-[26%] dm-stars-cycle"
                viewBox="0 0 400 90"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <circle cx="38" cy="18" r="1.2" fill="#FFFDF0" opacity="0.9" />
                <circle cx="76" cy="34" r="0.9" fill="#E8F1FF" opacity="0.75" />
                <circle cx="118" cy="14" r="1.3" fill="#FFFDF0" opacity="0.95" />
                <circle cx="162" cy="26" r="0.8" fill="#FFFDF0" opacity="0.7" />
                <circle cx="238" cy="16" r="1.2" fill="#E8F1FF" opacity="0.9" />
                <circle cx="284" cy="28" r="1.0" fill="#FFFDF0" opacity="0.8" />
                <circle cx="326" cy="14" r="1.4" fill="#FFFDF0" opacity="0.95" />
                <circle cx="362" cy="30" r="0.9" fill="#E8F1FF" opacity="0.8" />
                <circle cx="195" cy="40" r="0.75" fill="#FFFDF0" opacity="0.65" />
              </svg>

              {/* Warm lantern pinpoints on distant village huts at dusk & night */}
              <div className="pointer-events-none absolute inset-0 dm-village-glow" aria-hidden="true">
                <span className="absolute left-[22.8%] top-[33.5%] w-1.5 h-1.5 rounded-full bg-[#FFD27D] shadow-[0_0_8px_3px_rgba(255,196,88,0.8)]" />
                <span className="absolute left-[26.8%] top-[33.2%] w-1.5 h-1.5 rounded-full bg-[#FFD27D] shadow-[0_0_8px_3px_rgba(255,196,88,0.75)]" />
                <span className="absolute left-[66.2%] top-[34.2%] w-1.5 h-1.5 rounded-full bg-[#FFD27D] shadow-[0_0_8px_3px_rgba(255,196,88,0.8)]" />
                <span className="absolute left-[82.6%] top-[32.8%] w-1.5 h-1.5 rounded-full bg-[#FFD27D] shadow-[0_0_9px_3px_rgba(255,196,88,0.85)]" />
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium">
                  <CloudSun className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('heroImgBadgeLeft')}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  {t('heroImgBadgeRight')}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* OUR 6 IMPLEMENTED CROPS (Read-only cards; action opens Login Required modal) */}
        {settings.showCrops && (
          <section id="crops" className="scroll-mt-24 space-y-5">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-deep">
                {t('cropsTitle')}
              </h2>
              <p className="text-sm text-dm-muted-mid mt-1">{t('cropsSubtitle')}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {crops.map((crop) => {
                const displayName = getCropDisplayName(crop, language);
                const shortName = getCropShortName(crop.slug, crop.nameEn, language);
                const tagKeys = CROP_TAG_KEYS[crop.slug] ?? [];
                return (
                  <article
                    key={crop.id}
                    className="group bg-dm-surface border border-dm-border rounded-2xl overflow-hidden flex flex-col hover:border-dm-accent-soft transition-colors"
                  >
                    <CropVisual
                      slug={crop.slug}
                      name={displayName}
                      imageUrl={crop.imageUrl}
                      className="aspect-[16/10]"
                    />
                    <div className="p-3.5 flex flex-col flex-1 gap-3">
                      <h3 className="font-bold text-[15px] text-dm-ink-card leading-snug">
                        {displayName}
                      </h3>
                      <p className="text-[11px] text-dm-muted line-clamp-2 flex-1">
                        {tagKeys.length > 0
                          ? tagKeys.slice(0, 2).map((k) => t(k)).join(' · ')
                          : crop.idealSeason || crop.description}
                      </p>
                      <button
                        type="button"
                        onClick={requireLogin}
                        className="w-full min-h-[36px] px-3 bg-dm-dark hover:bg-dm-dark-hover text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span className="truncate">
                          {t('explorePrefix')} {shortName}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* 3 FEATURE HIGHLIGHT STRIP */}
        <section className="grid md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={requireLogin}
            className="text-left bg-dm-surface border border-dm-accent rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 hover:bg-dm-light/40 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-dm-light text-dm-accent flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-dm-ink-card flex items-center gap-1.5">
                <span>{t('highlightScanTitle')}</span>
                <Lock className="w-3 h-3 text-dm-accent" />
              </h3>
              <p className="text-xs text-dm-muted mt-1 leading-relaxed">
                {t('highlightScanDesc')}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => scrollTo('market')}
            className="text-left bg-dm-surface border border-dm-border hover:border-dm-accent-soft rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-dm-light text-dm-accent flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-dm-ink-card">{t('highlightMandiTitle')}</h3>
              <p className="text-xs text-dm-muted mt-1 leading-relaxed">
                {t('highlightMandiDesc')}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => scrollTo('weather')}
            className="text-left bg-dm-surface border border-dm-border hover:border-dm-accent-soft rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-dm-light text-dm-accent flex items-center justify-center shrink-0">
              <CloudSun className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-dm-ink-card">{t('highlightWeatherTitle')}</h3>
              <p className="text-xs text-dm-muted mt-1 leading-relaxed">
                {t('highlightWeatherDesc')}
              </p>
            </div>
          </button>
        </section>

        {/* AI CROP DISEASE SCANNER PREVIEW (Strictly Read-Only; opens Login Required Popup) */}
        {settings.showAiScan && (
          <section
            id="scan"
            className="scroll-mt-24 bg-dm-surface border border-dm-border dm-card-edge rounded-3xl p-5 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-deep">
                {t('pubScanTitle')} — Preview
              </h2>
              <p className="text-sm text-dm-muted-mid mt-1">
                Sign in as a Farmer to upload leaf photos for instant AI diagnosis across our 6 supported crops.
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={requireLogin}
                  className="flex-1 rounded-2xl border-2 border-dashed border-dm-border-soft bg-dm-bg hover:bg-dm-light/50 p-6 text-center min-h-[200px] flex flex-col items-center justify-center gap-3 transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl bg-dm-light text-dm-accent flex items-center justify-center">
                    <Upload className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-bold text-sm text-dm-ink-card">{t('pubScanChooseBtn')}</p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    {[SAMPLE_TOMATO_IMG, SAMPLE_RICE_IMG, SAMPLE_MAIZE_IMG, SAMPLE_RAGI_IMG].map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt="Sample crop"
                        className="w-11 h-11 rounded-lg object-cover border border-dm-border"
                      />
                    ))}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={requireLogin}
                  className="w-full min-h-[46px] px-5 bg-[#76A888] hover:bg-dm-dark dark:bg-[#243022] dark:hover:bg-[#2D3C2A] dark:border dark:border-[#3E5039] dark:text-[#E2B664] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>{t('pubScanAnalyzeBtn')}</span>
                </button>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-dm-border bg-dm-bg p-5 flex flex-col sm:flex-row items-center gap-5">
                <div className="relative w-full sm:w-56 aspect-square rounded-xl overflow-hidden shrink-0 border border-dm-border-mid">
                  <img
                    src={SAMPLE_TOMATO_IMG}
                    alt="Sample Tomato Early Blight inspection preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-5 border-2 border-white/90 rounded-lg pointer-events-none" />
                </div>
                <div className="space-y-2.5 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-dm-amber-text">
                    Sample Preview
                  </p>
                  <h3 className="font-editorial text-2xl font-bold text-dm-ink-card">
                    Tomato Early Blight
                  </h3>
                  <p className="text-sm font-semibold text-dm-accent font-mono tabular-nums">
                    Confidence: 94%
                  </p>
                  <div className="pt-1 space-y-1">
                    <p className="text-xs font-bold text-dm-ink-card">Suggested Action</p>
                    <p className="text-xs text-dm-muted-mid leading-relaxed">
                      Apply organic copper or neem-based spray, prune affected lower leaves, and avoid overhead watering.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Guide to 6 Supported Crops & Common Diseases */}
            <div className="pt-2 space-y-3">
              <h3 className="font-bold text-sm text-dm-ink-card">
                Visual Guide to 6 Supported Crops &amp; Common Diseases
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {crops.map((crop) => {
                  const displayName = getCropDisplayName(crop, language);
                  return (
                    <button
                      key={`guide-${crop.id}`}
                      type="button"
                      onClick={requireLogin}
                      className="group text-left bg-dm-bg-card-alt hover:bg-dm-light/50 border border-dm-border rounded-xl overflow-hidden transition-colors cursor-pointer"
                    >
                      <CropVisual
                        slug={crop.slug}
                        name={displayName}
                        imageUrl={crop.imageUrl}
                        className="aspect-[16/10]"
                      />
                      <div className="p-2.5">
                        <p className="text-xs font-bold text-dm-ink-card truncate">{displayName}</p>
                        <p className="text-[10px] text-dm-muted truncate mt-0.5">
                          {CROP_COMMON_DISEASES[crop.slug] || crop.idealSeason || 'Crop guide'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* MANDI MARKET PRICES + WEEKLY PRICE TREND CHART */}
        {settings.showMarketPrices && (
          <section id="market" className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-dm-accent mb-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${hasLivePrices ? 'bg-dm-accent animate-pulse' : 'bg-dm-amber-text'}`}
                    aria-hidden="true"
                  />
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {hasLivePrices
                      ? 'Official Mandi Wire · Open Gov Data'
                      : 'Market Preview · Sample Snapshot'}
                  </span>
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-deep">
                  {t('pubMandiTitle')} — Harvest Price Pulse
                </h2>
                <p className="text-sm text-dm-muted-mid mt-1">
                  {hasLivePrices
                    ? "Direct auction rates synced from India's official AGMARKNET open-data registry (data.gov.in). Sample fallback rows remain marked."
                    : `${t('sampleData')} · ${t('pubMandiNotice')}`}
                </p>
              </div>
              <button
                type="button"
                onClick={requireLogin}
                className="min-h-[38px] px-4 rounded-xl bg-dm-surface hover:bg-dm-light border border-dm-border text-xs font-semibold text-dm-accent inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Full Market Tools</span>
              </button>
            </div>

            <div className="grid lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-dm-bg text-xs text-dm-muted border-b border-dm-border">
                      <tr>
                        <th className="text-left px-4 py-3 font-semibold">{t('colCrop')}</th>
                        <th className="text-left px-4 py-3 font-semibold">{t('colMandi')}</th>
                        <th className="text-right px-4 py-3 font-semibold">{t('colMin')}</th>
                        <th className="text-right px-4 py-3 font-semibold">{t('colMax')}</th>
                        <th className="text-right px-4 py-3 font-semibold">{t('colModal')}</th>
                        <th className="text-left px-4 py-3 font-semibold">{t('colSourceDate')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dm-divide">
                      {previewPrices.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-sm text-dm-muted">
                            {t('noData')}
                          </td>
                        </tr>
                      ) : (
                        previewPrices.map((p) => (
                          <tr
                            key={p.id}
                            onClick={requireLogin}
                            className="hover:bg-dm-bg-card-alt cursor-pointer"
                          >
                            <td className="px-4 py-3 font-semibold text-dm-ink-card">
                              {getCropDisplayName(
                                { slug: p.cropSlug, nameEn: p.cropName, nameKn: p.cropNameKn, nameHi: p.cropNameHi },
                                language,
                              )}
                            </td>
                            <td className="px-4 py-3 text-dm-muted-mid text-xs sm:text-sm">
                              {p.mandiName}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-dm-muted">
                              {formatCurrency(p.minPrice)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-dm-muted">
                              {formatCurrency(p.maxPrice)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-dm-accent">
                              {formatCurrency(p.modalPrice)}
                            </td>
                            <td className="px-4 py-3 text-xs text-dm-muted">
                              <span className="font-semibold text-dm-amber-text">
                                {p.sourceType === 'sample' ? t('sampleData') : t('adminVerified')}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-4 bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm text-dm-ink-card">Weekly Price Trend (₹/qtl)</h3>
                <div className="h-56">
                  {trendData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-dm-muted">
                      {t('noData')}
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2C3428' : '#E5EDE7'} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} />
                        <YAxis tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} width={48} />
                        <Tooltip />
                        <Line type="monotone" dataKey="rice" name="Rice" stroke={isDark ? '#E2B664' : '#145C38'} strokeWidth={2.2} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="tomato" name="Tomato" stroke={isDark ? '#6DA680' : '#218C52'} strokeWidth={2.2} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="maize" name="Maize" stroke={isDark ? '#C97E5D' : '#68A37E'} strokeWidth={2} dot={{ r: 2.5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <p className="text-[11px] text-dm-muted">
                  {t('sampleData')} · Derived from database mandi entries.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* WEATHER & FARMING ADVISORY */}
        {settings.showWeather && (
          <section id="weather" className="scroll-mt-24 space-y-4">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-deep">
                {t('pubWeatherTitle')}
              </h2>
              <p className="text-sm text-dm-muted-mid mt-1">{t('pubWeatherSubtitle')}</p>
            </div>

            {weatherError ? (
              <div className="p-6 rounded-2xl bg-dm-surface border border-dm-border text-sm text-dm-muted">
                {weatherError}
              </div>
            ) : !weather ? (
              <div className="p-8 rounded-2xl bg-dm-surface border border-dm-border text-sm text-dm-muted text-center">
                {t('loading')}
              </div>
            ) : (
              <div className="grid lg:grid-cols-12 gap-5 items-stretch">
                <WeatherSkyCard
                  condition={weather.current.condition}
                  rainProbability={weather.current.rainProbability}
                  className="lg:col-span-6 p-6"
                >
                  <div className="flex flex-col justify-between gap-5 h-full">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-sky-50/95 font-medium drop-shadow-xs">{t('liveWeather')}</p>
                        <p className="text-lg font-bold mt-0.5 flex items-center gap-1.5 drop-shadow-xs">
                          <MapPin className="w-4 h-4 text-sky-100" aria-hidden="true" />
                          {weather.location}
                        </p>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-white/18 backdrop-blur-xs border border-white/25 flex items-center justify-center shadow-sm">
                        <WeatherConditionIcon
                          condition={weather.current.condition}
                          className="w-7 h-7 text-amber-100 drop-shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="text-4xl sm:text-5xl font-mono font-bold tabular-nums drop-shadow-sm">
                          {weather.current.temperature}°C
                        </p>
                        <p className="text-sm text-sky-50 font-medium mt-1 drop-shadow-xs">{weather.current.condition}</p>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                        {weather.forecast.slice(0, 5).map((day) => (
                          <div
                            key={day.date}
                            className="px-2 py-2 rounded-xl bg-white/16 backdrop-blur-xs border border-white/20 text-center text-[10px]"
                          >
                            <p className="font-semibold text-sky-100">{day.date.slice(5)}</p>
                            <div className="flex justify-center my-1">
                              <WeatherConditionIcon condition={day.condition} className="w-3.5 h-3.5 text-white" />
                            </div>
                            <p className="font-mono font-bold tabular-nums">{day.tempMax}°</p>
                            <p className="text-sky-100/85">{day.rainProbability}%</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/25 text-xs">
                      <span className="flex items-center gap-1.5 drop-shadow-xs">
                        <Droplets className="w-3.5 h-3.5 text-sky-100 shrink-0" />
                        {t('humidity')}: <strong className="font-mono">{weather.current.humidity}%</strong>
                      </span>
                      <span className="drop-shadow-xs">
                        {t('rainChance')}: <strong className="font-mono">{weather.current.rainProbability}%</strong>
                      </span>
                      <span className="flex items-center gap-1.5 drop-shadow-xs">
                        <Wind className="w-3.5 h-3.5 text-sky-100 shrink-0" />
                        <strong className="font-mono">{weather.current.windSpeed} km/h</strong>
                      </span>
                    </div>
                  </div>
                </WeatherSkyCard>

                <div className="lg:col-span-6 flex flex-col justify-between gap-4">
                  <div className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-2 flex-1">
                    <p className="text-xs font-semibold text-dm-accent">
                      {t('pubWeatherAdvisoryHeading')}
                    </p>
                    <h3 className="font-bold text-base text-dm-ink-card">
                      {weather.advisory.headline}
                    </h3>
                    <p className="text-xs sm:text-sm text-dm-muted-mid leading-relaxed">
                      {weather.advisory.recommendations[0]}
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    {[
                      { title: 'Sowing Guidance', text: weather.advisory.recommendations[1] || 'Check soil moisture before sowing.' },
                      { title: 'Irrigation Alerts', text: weather.current.rainProbability > 40 ? 'Pause scheduled irrigation ahead of rain.' : 'Optimal morning watering window.' },
                      { title: 'Pest Risk Warning', text: weather.current.humidity > 75 ? 'High humidity — inspect leaves for blight.' : 'Low pest advisory forecast.' },
                    ].map((card) => (
                      <div key={card.title} className="bg-dm-surface border border-dm-border rounded-xl p-3.5 space-y-1">
                        <p className="text-xs font-bold text-dm-accent">{card.title}</p>
                        <p className="text-[11px] text-dm-muted leading-snug">{card.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* NEARBY AGRI SERVICES */}
        {settings.showServices && (
          <section id="services" className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-deep">
                  {t('pubServicesTitle')}
                </h2>
                <p className="text-sm text-dm-muted-mid mt-1">{t('pubServicesSubtitle')}</p>
              </div>
              <button
                type="button"
                onClick={requireLogin}
                className="min-h-[38px] px-4 rounded-xl bg-dm-surface hover:bg-dm-light border border-dm-border text-xs font-semibold text-dm-accent inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Open Full Map</span>
              </button>
            </div>

            {services.length === 0 ? (
              <div className="bg-dm-surface border border-dm-border rounded-2xl p-8 text-center space-y-3">
                <Store className="w-8 h-8 text-dm-accent-soft mx-auto" aria-hidden="true" />
                <p className="text-sm text-dm-muted max-w-lg mx-auto">
                  {t('pubServicesEmpty')}
                </p>
                {settings.allowPublicRegistration && (
                  <button
                    type="button"
                    onClick={() => onGoSignup('provider')}
                    className="min-h-[40px] px-5 bg-dm-dark hover:bg-dm-dark-hover text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    {t('pubServicesRegisterCta')}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {services.slice(0, 4).map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={requireLogin}
                    className="text-left bg-dm-surface border border-dm-border hover:border-dm-accent-soft rounded-2xl overflow-hidden flex flex-col transition-colors cursor-pointer"
                  >
                    <div className="aspect-[16/10] bg-dm-light flex items-center justify-center overflow-hidden">
                      <ServiceVisual
                        categorySlug={svc.categorySlug}
                        imageUrl={svc.imageUrl}
                        alt={svc.serviceName}
                      />
                    </div>
                    <div className="p-4 space-y-1.5 flex-1">
                      <h3 className="font-bold text-sm text-dm-ink-card truncate">
                        {svc.serviceName}
                      </h3>
                      <p className="text-xs text-dm-muted truncate">{svc.businessName}</p>
                      <div className="flex items-center justify-between text-xs pt-1 text-dm-muted">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-dm-accent shrink-0" />
                          {svc.district}
                        </span>
                        {Boolean(svc.avgRating) && (
                          <span className="flex items-center gap-0.5 font-mono font-semibold text-dm-ink-card">
                            <Star className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]" />
                            {svc.avgRating}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-dm-accent pt-1">
                        {svc.categoryName}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* OFFICIAL GOVERNMENT SCHEMES */}
        {settings.showSchemes && (
          <section id="schemes" className="scroll-mt-24 space-y-4">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-deep">
                {t('pubSchemesTitle')}
              </h2>
              <p className="text-sm text-dm-muted-mid mt-1">{t('pubSchemesSubtitle')}</p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {schemes.slice(0, 4).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={requireLogin}
                  className="text-left bg-dm-surface border border-dm-border hover:border-dm-accent-soft rounded-2xl p-5 flex flex-col justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-dm-light text-dm-accent flex items-center justify-center">
                      <Landmark className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-sm text-dm-ink-card leading-snug">{sc.name}</h3>
                    <p className="text-xs text-dm-muted line-clamp-3 leading-relaxed">
                      {sc.description}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-dm-accent inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>Sign in to view details</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* VOICES FROM THE FIELD — FARMER SUCCESS STORIES (Admin-Managed) */}
        {stories.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-deep">
              Voices from the Field — Farmer Success Stories
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {stories.map((st) => (
                <article
                  key={st.id}
                  className="bg-dm-surface border border-dm-border rounded-2xl p-4 sm:p-5 flex items-start gap-4"
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-dm-light border border-dm-border overflow-hidden flex items-center justify-center shrink-0">
                    {st.imageUrl ? (
                      <img
                        src={st.imageUrl}
                        alt={st.authorName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Sprout className="w-7 h-7 text-dm-accent" aria-hidden="true" />
                    )}
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <p className="font-bold text-sm text-dm-ink-card">
                        {st.authorName} ({st.location})
                      </p>
                      {st.isSample && (
                        <span className="text-[10px] font-semibold text-dm-amber-text">
                          · Sample Story
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-dm-muted-mid leading-relaxed flex items-start gap-1.5">
                      <Quote className="w-3.5 h-3.5 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{st.quote}</span>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* CLEAN FOOTER */}
      <footer className="bg-dm-surface border-t border-dm-border-header py-7 px-4 sm:px-6">
        <div className="max-w-[1400px] mx-auto space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandMark compact />
              <span className="hidden md:inline text-xs text-dm-muted">
                {t('footerCopy')}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-dm-ink-body">
              {settings.showCrops && (
                <button type="button" onClick={() => scrollTo('crops')} className="hover:text-dm-accent cursor-pointer">
                  {t('navCrops')}
                </button>
              )}
              {settings.showMarketPrices && (
                <button type="button" onClick={() => scrollTo('market')} className="hover:text-dm-accent cursor-pointer">
                  {t('navMandi')}
                </button>
              )}
              {settings.showSchemes && (
                <button type="button" onClick={() => scrollTo('schemes')} className="hover:text-dm-accent cursor-pointer">
                  {t('navSchemes')}
                </button>
              )}
              <button type="button" onClick={onGoLogin} className="text-dm-accent hover:underline cursor-pointer">
                {t('login')}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-dm-divide-soft flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-dm-muted-dim">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3 h-3" />
                Kisan Call Centre: {settings.supportPhone || '1800-180-1551'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {settings.supportEmail || 'support@dartimitr.gov.in'}
              </span>
            </div>
            <p>© 2026 {t('footerRights')}</p>
          </div>
        </div>
      </footer>

      {/* Login Required Popup Modal */}
      <LoginRequiredModal
        open={loginPopupOpen}
        onClose={() => setLoginPopupOpen(false)}
        onLogin={() => {
          setLoginPopupOpen(false);
          onGoLogin();
        }}
        onRegister={() => {
          setLoginPopupOpen(false);
          onGoSignup('farmer');
        }}
      />
    </div>
  );
}
