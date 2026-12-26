import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Bookmark, Search, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useTheme } from '../../contexts/ThemeContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type { Crop, MarketPrice } from '../../types/dartimitr.ts';
import { formatCurrency, formatDate } from '../../utils/format.ts';

interface MarketPricesPageProps {
  crops: Crop[];
  prices: MarketPrice[];
  savedMarkets: Array<{ cropId: number; mandiName: string }>;
  onSavedChanged: () => Promise<void>;
}

export function MarketPricesPage({
  crops,
  prices,
  savedMarkets,
  onSavedChanged,
}: MarketPricesPageProps) {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const { showToast } = useToast();

  const [regionScope, setRegionScope] = useState<'karnataka' | 'india'>('karnataka');
  const [cropFilter, setCropFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);

  const karnatakaPrices = useMemo(
    () => prices.filter((p) => (p.state || '').trim().toLowerCase() === 'karnataka'),
    [prices],
  );

  const regionPrices = useMemo(
    () => (regionScope === 'karnataka' ? karnatakaPrices : prices),
    [regionScope, karnatakaPrices, prices],
  );

  const districts = useMemo(
    () => Array.from(new Set(regionPrices.map((p) => p.district))).sort(),
    [regionPrices],
  );

  const isSaved = (cropId: number, mandiName: string) =>
    savedMarkets.some((m) => m.cropId === cropId && m.mandiName === mandiName);

  const filtered = useMemo(() => {
    return regionPrices.filter((p) => {
      if (cropFilter !== 'all' && p.cropSlug !== cropFilter) return false;
      if (districtFilter !== 'all' && p.district !== districtFilter) return false;
      if (
        search &&
        !p.mandiName.toLowerCase().includes(search.toLowerCase()) &&
        !p.cropName.toLowerCase().includes(search.toLowerCase()) &&
        !p.location.toLowerCase().includes(search.toLowerCase()) &&
        !p.state.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      if (onlySaved && !isSaved(p.cropId, p.mandiName)) return false;
      return true;
    });
  }, [regionPrices, cropFilter, districtFilter, search, onlySaved, savedMarkets]);

  const trendCropSlug = cropFilter === 'all' ? 'rice' : cropFilter;
  const trendData = useMemo(() => {
    const byDate = new Map<string, number[]>();
    for (const p of regionPrices) {
      if (p.cropSlug !== trendCropSlug) continue;
      const arr = byDate.get(p.priceDate) ?? [];
      arr.push(p.modalPrice);
      byDate.set(p.priceDate, arr);
    }
    return Array.from(byDate.entries())
      .map(([date, vals]) => ({
        date: date.slice(5),
        modalPrice: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [regionPrices, trendCropSlug]);

  const toggleSave = async (cropId: number, mandiName: string) => {
    try {
      const res = await authFetch('/api/farmer/saved/markets', {
        method: 'POST',
        body: JSON.stringify({ cropId, mandiName }),
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { saved: boolean };
      showToast(data.saved ? 'Market saved.' : 'Removed from saved markets.', 'info');
      await onSavedChanged();
    } catch {
      showToast('Could not update saved market.', 'error');
    }
  };

  const hasLivePrices = useMemo(
    () => prices.some((p) => p.sourceType === 'live'),
    [prices],
  );
  const hasSamplePrices = useMemo(
    () => prices.some((p) => p.sourceType === 'sample'),
    [prices],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">
            {t('marketPrices')}
          </h1>
          <p className="text-sm text-dm-muted mt-1">
            Daily wholesale mandi prices across regional APMCs with source transparency
          </p>
        </div>
        {hasLivePrices ? (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#16A34A] bg-dm-light border border-dm-border px-3 py-2 rounded-xl">
            <span>
              Live AGMARKNET feed active
              {hasSamplePrices ? ' · Sample Data rows clearly labeled' : ''}
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-dm-amber-strong bg-dm-amber-bg border border-dm-amber-border px-3 py-2 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sample Data clearly labeled until live APMC feed is connected</span>
          </div>
        )}
      </div>

      {/* Karnataka APMCs vs All India APMCs Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Select APMC market region"
          className="inline-flex p-1 bg-dm-light border border-dm-border rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={regionScope === 'karnataka'}
            onClick={() => {
              setRegionScope('karnataka');
              setDistrictFilter('all');
            }}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              regionScope === 'karnataka'
                ? 'bg-dm-primary text-white shadow-xs'
                : 'text-dm-accent hover:text-dm-ink'
            }`}
          >
            Karnataka APMCs ({karnatakaPrices.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={regionScope === 'india'}
            onClick={() => {
              setRegionScope('india');
              setDistrictFilter('all');
            }}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              regionScope === 'india'
                ? 'bg-dm-primary text-white shadow-xs'
                : 'text-dm-accent hover:text-dm-ink'
            }`}
          >
            All India APMCs ({prices.length})
          </button>
        </div>
        <span className="text-xs text-dm-muted">
          {regionScope === 'karnataka'
            ? `Showing ${filtered.length} Karnataka APMC rate${filtered.length === 1 ? '' : 's'}`
            : `Showing ${filtered.length} All-India APMC rate${filtered.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {/* Filters */}
      <div className="bg-dm-surface border border-dm-border rounded-2xl p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-dm-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search mandi or crop..."
            className="w-full min-h-[42px] pl-9 pr-3 border border-dm-border rounded-xl text-sm"
          />
        </div>
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
        >
          <option value="all">All 6 Crops</option>
          {crops.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.nameEn}
            </option>
          ))}
        </select>
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
        >
          <option value="all">All Districts</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setOnlySaved((v) => !v)}
          className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
            onlySaved
              ? 'bg-dm-primary border-dm-accent-soft text-white'
              : 'bg-dm-bg border-dm-border text-dm-accent hover:bg-dm-light'
          }`}
        >
          {onlySaved ? 'Showing Saved Only' : 'Saved Markets'}
        </button>
      </div>

      {/* Price Trend Chart */}
      {trendData.length > 0 && (
        <div className="bg-dm-surface border border-dm-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-dm-ink capitalize">
              {trendCropSlug} Modal Price Trend (INR / Quintal)
            </h2>
            <span
              className={`text-xs font-medium ${
                hasLivePrices ? 'text-[#16A34A]' : 'text-[#D97706]'
              }`}
            >
              {hasLivePrices ? 'Includes Live AGMARKNET Data' : 'Sample Data'}
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2C3428' : '#E5EDE7'} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: isDark ? '#9BA392' : '#526054' }} />
                <YAxis tick={{ fontSize: 12, fill: isDark ? '#9BA392' : '#526054' }} width={60} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="modalPrice"
                  name="Modal Price (INR)"
                  stroke={isDark ? '#E2B664' : '#218C52'}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: isDark ? '#C99A4E' : '#145C38' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Market Table */}
      <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-dm-bg text-xs text-dm-muted border-b border-dm-border">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Crop</th>
                <th className="text-left px-4 py-3 font-semibold">Mandi / District</th>
                <th className="text-right px-4 py-3 font-semibold">Min</th>
                <th className="text-right px-4 py-3 font-semibold">Max</th>
                <th className="text-right px-4 py-3 font-semibold">Modal</th>
                <th className="text-left px-4 py-3 font-semibold">Source · Date</th>
                <th className="text-right px-4 py-3 font-semibold">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dm-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-dm-muted space-y-2">
                    <p>
                      {regionScope === 'karnataka'
                        ? 'No live Karnataka APMC records match these filters today.'
                        : 'No market price records match these filters.'}
                    </p>
                    {regionScope === 'karnataka' && prices.length > karnatakaPrices.length && (
                      <button
                        type="button"
                        onClick={() => {
                          setRegionScope('india');
                          setDistrictFilter('all');
                        }}
                        className="text-xs font-semibold text-dm-accent hover:underline cursor-pointer"
                      >
                        View All India APMCs instead
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const saved = isSaved(p.cropId, p.mandiName);
                  return (
                    <tr key={p.id} className="hover:bg-dm-bg">
                      <td className="px-4 py-3 font-semibold text-dm-ink whitespace-nowrap">
                        {p.cropName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-dm-ink font-medium">{p.mandiName}</p>
                        <p className="text-xs text-dm-muted">
                          {p.district}, {p.state}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-dm-muted whitespace-nowrap">
                        {formatCurrency(p.minPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-dm-muted whitespace-nowrap">
                        {formatCurrency(p.maxPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-dm-accent whitespace-nowrap">
                        {formatCurrency(p.modalPrice)}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            p.sourceType === 'sample'
                              ? 'text-[#D97706] font-semibold'
                              : 'text-[#16A34A] font-semibold'
                          }
                        >
                          {p.sourceType === 'sample'
                            ? 'Sample Data'
                            : p.sourceType === 'live'
                              ? 'Live AGMARKNET'
                              : p.sourceType === 'admin'
                                ? 'Admin Verified'
                                : p.sourceType.toUpperCase()}
                        </span>
                        <span className="text-dm-muted"> · {formatDate(p.priceDate)}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleSave(p.cropId, p.mandiName)}
                          className={`p-2 rounded-lg cursor-pointer ${
                            saved
                              ? 'text-dm-accent-soft bg-dm-light'
                              : 'text-dm-muted hover:bg-dm-light'
                          }`}
                          aria-label={saved ? 'Remove saved market' : 'Save market'}
                        >
                          <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
