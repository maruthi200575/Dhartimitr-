import { useCallback, useEffect, useState } from 'react';
import { FarmerLayout, type FarmerTab } from '../../layouts/FarmerLayout.tsx';
import { FarmerHome } from './FarmerHome.tsx';
import { CropScanPage } from './CropScanPage.tsx';
import { AssistantPage } from './AssistantPage.tsx';
import { MarketPricesPage } from './MarketPricesPage.tsx';
import { SchemesPage } from './SchemesPage.tsx';
import { ProfitCalculatorPage } from './ProfitCalculatorPage.tsx';
import { NearbyServicesPage } from './NearbyServicesPage.tsx';
import { WeatherPage } from './WeatherPage.tsx';
import { CropInfoPage } from './CropInfoPage.tsx';
import { FarmerProfilePage } from './FarmerProfilePage.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type {
  Article,
  Crop,
  CropScan,
  Farm,
  MarketPrice,
  NotificationItem,
  ProfitCalculation,
  Scheme,
  ServiceCategory,
  ServiceEnquiry,
  WeatherData,
} from '../../types/dartimitr.ts';

export function FarmerApp() {
  const { appUser } = useAuth();
  const [activeTab, setActiveTab] = useState<FarmerTab>('home');

  const [crops, setCrops] = useState<Crop[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [scans, setScans] = useState<CropScan[]>([]);
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [savedSchemeIds, setSavedSchemeIds] = useState<number[]>([]);
  const [savedMarkets, setSavedMarkets] = useState<Array<{ cropId: number; mandiName: string }>>([]);
  const [calculations, setCalculations] = useState<ProfitCalculation[]>([]);
  const [enquiries, setEnquiries] = useState<ServiceEnquiry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [district, setDistrict] = useState(appUser?.district || 'Bengaluru Rural');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const loadWeather = useCallback(async (dist: string, gps: { lat: number; lng: number } | null) => {
    setWeatherError(null);
    try {
      const qs = new URLSearchParams();
      if (gps) {
        qs.set('lat', String(gps.lat));
        qs.set('lng', String(gps.lng));
      } else {
        qs.set('district', dist);
      }
      const res = await fetch(`/api/public/weather?${qs.toString()}`);
      const data = (await res.json().catch(() => ({}))) as Partial<WeatherData> & { error?: string };
      if (!res.ok || !data.current || typeof data.current.temperature !== 'number') {
        throw new Error(data.error || 'Weather service unavailable.');
      }
      setWeather(data as WeatherData);
    } catch (err) {
      setWeatherError(err instanceof Error ? err.message : 'Unable to load weather.');
    }
  }, []);

  const loadPublic = useCallback(async () => {
    const [cRes, pRes, sRes, aRes, catRes] = await Promise.all([
      fetch('/api/public/crops', { cache: 'no-store' }),
      fetch('/api/public/market-prices', { cache: 'no-store' }),
      fetch('/api/public/schemes', { cache: 'no-store' }),
      fetch('/api/public/articles', { cache: 'no-store' }),
      fetch('/api/public/service-categories', { cache: 'no-store' }),
    ]);
    if (cRes.ok) setCrops(((await cRes.json()) as { crops: Crop[] }).crops);
    if (pRes.ok) setPrices(((await pRes.json()) as { prices: MarketPrice[] }).prices);
    if (sRes.ok) setSchemes(((await sRes.json()) as { schemes: Scheme[] }).schemes);
    if (aRes.ok) setArticles(((await aRes.json()) as { articles: Article[] }).articles);
    if (catRes.ok) setCategories(((await catRes.json()) as { categories: ServiceCategory[] }).categories);
  }, []);

  const loadFarms = useCallback(async () => {
    const res = await authFetch('/api/farmer/farms');
    if (res.ok) setFarms(((await res.json()) as { farms: Farm[] }).farms);
  }, []);

  const loadScans = useCallback(async () => {
    const res = await authFetch('/api/farmer/scans');
    if (res.ok) setScans(((await res.json()) as { scans: CropScan[] }).scans);
  }, []);

  const loadSaved = useCallback(async () => {
    const res = await authFetch('/api/farmer/saved');
    if (res.ok) {
      const data = (await res.json()) as {
        schemeIds: number[];
        markets: Array<{ cropId: number; mandiName: string }>;
      };
      setSavedSchemeIds(data.schemeIds);
      setSavedMarkets(data.markets);
    }
  }, []);

  const loadProfits = useCallback(async () => {
    const res = await authFetch('/api/farmer/profits');
    if (res.ok) setCalculations(((await res.json()) as { calculations: ProfitCalculation[] }).calculations);
  }, []);

  const loadEnquiriesAndNotifs = useCallback(async () => {
    const [eRes, nRes] = await Promise.all([
      authFetch('/api/farmer/enquiries'),
      authFetch('/api/farmer/notifications'),
    ]);
    if (eRes.ok) setEnquiries(((await eRes.json()) as { enquiries: ServiceEnquiry[] }).enquiries);
    if (nRes.ok) setNotifications(((await nRes.json()) as { notifications: NotificationItem[] }).notifications);
  }, []);

  useEffect(() => {
    loadPublic().catch(() => {});
    loadFarms().catch(() => {});
    loadScans().catch(() => {});
    loadSaved().catch(() => {});
    loadProfits().catch(() => {});
    loadEnquiriesAndNotifs().catch(() => {});
  }, [loadPublic, loadFarms, loadScans, loadSaved, loadProfits, loadEnquiriesAndNotifs]);

  useEffect(() => {
    loadWeather(district, coords).catch(() => {});
  }, [district, coords, loadWeather]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <FarmerLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={notifications}
    >
      {activeTab === 'home' && (
        <FarmerHome
          crops={crops}
          farms={farms}
          scans={scans}
          prices={prices}
          schemes={schemes}
          savedSchemeIds={savedSchemeIds}
          articles={articles}
          weather={weather}
          weatherError={weatherError}
          onRetryWeather={() => loadWeather(district, coords)}
          onNavigate={setActiveTab}
          onFarmsChanged={loadFarms}
        />
      )}
      {activeTab === 'scan' && (
        <CropScanPage crops={crops} scans={scans} onScanSaved={loadScans} />
      )}
      {activeTab === 'assistant' && <AssistantPage />}
      {activeTab === 'market' && (
        <MarketPricesPage
          crops={crops}
          prices={prices}
          savedMarkets={savedMarkets}
          onSavedChanged={loadSaved}
        />
      )}
      {activeTab === 'schemes' && (
        <SchemesPage
          schemes={schemes}
          savedSchemeIds={savedSchemeIds}
          onSavedChanged={loadSaved}
        />
      )}
      {activeTab === 'calculator' && (
        <ProfitCalculatorPage
          crops={crops}
          calculations={calculations}
          onChanged={loadProfits}
        />
      )}
      {activeTab === 'services' && (
        <NearbyServicesPage
          categories={categories}
          farmerDistrict={district}
          farmerCoords={coords}
        />
      )}
      {activeTab === 'weather' && (
        <WeatherPage
          weather={weather}
          error={weatherError}
          district={district}
          onDistrictChange={(d) => {
            setCoords(null);
            setDistrict(d);
          }}
          onUseLocation={handleUseLocation}
          onRetry={() => loadWeather(district, coords)}
        />
      )}
      {activeTab === 'crops' && <CropInfoPage crops={crops} />}
      {activeTab === 'profile' && (
        <FarmerProfilePage
          farms={farms}
          scans={scans}
          calculations={calculations}
          enquiries={enquiries}
        />
      )}
    </FarmerLayout>
  );
}
