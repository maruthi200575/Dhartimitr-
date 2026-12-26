import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Trash2, Save } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useTheme } from '../../contexts/ThemeContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type { Crop, ProfitCalculation } from '../../types/dartimitr.ts';
import { formatCurrency, formatDate } from '../../utils/format.ts';

interface ProfitCalculatorPageProps {
  crops: Crop[];
  calculations: ProfitCalculation[];
  onChanged: () => Promise<void>;
}

export function ProfitCalculatorPage({
  crops,
  calculations,
  onChanged,
}: ProfitCalculatorPageProps) {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const { showToast } = useToast();

  const [cropId, setCropId] = useState<number>(crops[0]?.id ?? 1);
  const [landArea, setLandArea] = useState('2');
  const [areaUnit, setAreaUnit] = useState<'acre' | 'hectare'>('acre');
  const [seedCost, setSeedCost] = useState('3500');
  const [fertilizerCost, setFertilizerCost] = useState('6000');
  const [pesticideCost, setPesticideCost] = useState('2500');
  const [labourCost, setLabourCost] = useState('12000');
  const [irrigationCost, setIrrigationCost] = useState('3000');
  const [otherCost, setOtherCost] = useState('2000');
  const [expectedYield, setExpectedYield] = useState('35');
  const [marketPrice, setMarketPrice] = useState('2500');
  const [saving, setSaving] = useState(false);

  const safeNum = (v: string) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  const results = useMemo(() => {
    const seed = safeNum(seedCost);
    const fert = safeNum(fertilizerCost);
    const pest = safeNum(pesticideCost);
    const lab = safeNum(labourCost);
    const irr = safeNum(irrigationCost);
    const oth = safeNum(otherCost);
    const totalInvestment = seed + fert + pest + lab + irr + oth;
    const expectedRevenue = safeNum(expectedYield) * safeNum(marketPrice);
    const netProfit = expectedRevenue - totalInvestment;
    const roi = totalInvestment > 0 ? (netProfit / totalInvestment) * 100 : 0;
    return {
      totalInvestment,
      expectedRevenue,
      netProfit,
      roi,
      breakdown: [
        { name: 'Seed', amount: seed },
        { name: 'Fertilizer', amount: fert },
        { name: 'Pesticide', amount: pest },
        { name: 'Labour', amount: lab },
        { name: 'Irrigation', amount: irr },
        { name: 'Other', amount: oth },
      ],
    };
  }, [
    seedCost,
    fertilizerCost,
    pesticideCost,
    labourCost,
    irrigationCost,
    otherCost,
    expectedYield,
    marketPrice,
  ]);

  const handleSave = async () => {
    const area = Number(landArea);
    if (!Number.isFinite(area) || area <= 0) {
      showToast('Enter a valid positive land area.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch('/api/farmer/profits', {
        method: 'POST',
        body: JSON.stringify({
          cropId: cropId || crops[0]?.id,
          landArea: area,
          areaUnit,
          seedCost: safeNum(seedCost),
          fertilizerCost: safeNum(fertilizerCost),
          pesticideCost: safeNum(pesticideCost),
          labourCost: safeNum(labourCost),
          irrigationCost: safeNum(irrigationCost),
          otherCost: safeNum(otherCost),
          expectedYield: safeNum(expectedYield),
          marketPrice: safeNum(marketPrice),
        }),
      });
      if (!res.ok) throw new Error();
      showToast('Profit calculation saved.', 'success');
      await onChanged();
    } catch {
      showToast('Failed to save calculation.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await authFetch(`/api/farmer/profits/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      await onChanged();
      showToast('Calculation deleted.', 'info');
    } catch {
      showToast('Could not delete calculation.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">{t('profitCalc')}</h1>
        <p className="text-sm text-dm-muted mt-1">
          Estimate total investment, expected revenue, net profit or loss, and ROI for any of the six crops
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-dm-muted mb-1">Crop</label>
              <select
                value={cropId}
                onChange={(e) => setCropId(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-dm-muted mb-1">Land Area</label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={landArea}
                onChange={(e) => setLandArea(e.target.value)}
                className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-dm-muted mb-1">Unit</label>
              <select
                value={areaUnit}
                onChange={(e) => setAreaUnit(e.target.value as 'acre' | 'hectare')}
                className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface"
              >
                <option value="acre">Acre</option>
                <option value="hectare">Hectare</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-dm-border">
            {[
              { label: 'Seed (INR)', value: seedCost, set: setSeedCost },
              { label: 'Fertilizer (INR)', value: fertilizerCost, set: setFertilizerCost },
              { label: 'Pesticide (INR)', value: pesticideCost, set: setPesticideCost },
              { label: 'Labour (INR)', value: labourCost, set: setLabourCost },
              { label: 'Irrigation (INR)', value: irrigationCost, set: setIrrigationCost },
              { label: 'Other (INR)', value: otherCost, set: setOtherCost },
            ].map((field) => (
              <div key={field.label}>
                <label className="block text-xs font-semibold text-dm-muted mb-1">
                  {field.label}
                </label>
                <input
                  type="number"
                  min="0"
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm font-mono tabular-nums"
                />
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-dm-border">
            <div>
              <label className="block text-xs font-semibold text-dm-muted mb-1">
                Expected Yield (Quintals)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={expectedYield}
                onChange={(e) => setExpectedYield(e.target.value)}
                className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-dm-muted mb-1">
                Market Price (INR / Quintal)
              </label>
              <input
                type="number"
                min="0"
                value={marketPrice}
                onChange={(e) => setMarketPrice(e.target.value)}
                className="w-full min-h-[42px] px-3 border border-dm-border rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full min-h-[46px] bg-dm-primary hover:bg-dm-dark disabled:opacity-60 text-white rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save Calculation'}
          </button>
        </div>

        {/* Summary & Breakdown */}
        <div className="lg:col-span-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
              <p className="text-xs text-dm-muted">Total Investment</p>
              <p className="text-2xl font-mono font-bold text-dm-ink tabular-nums mt-1">
                {formatCurrency(results.totalInvestment)}
              </p>
            </div>
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
              <p className="text-xs text-dm-muted">Expected Revenue</p>
              <p className="text-2xl font-mono font-bold text-dm-ink tabular-nums mt-1">
                {formatCurrency(results.expectedRevenue)}
              </p>
            </div>
            <div
              className={`rounded-2xl p-4 border ${
                results.netProfit >= 0
                  ? 'bg-dm-light border-dm-accent-soft/30 text-dm-accent'
                  : 'bg-dm-danger-bg border-dm-danger-border text-dm-danger-text'
              }`}
            >
              <p className="text-xs font-medium">
                {results.netProfit >= 0 ? 'Expected Net Profit' : 'Expected Net Loss'}
              </p>
              <p className="text-2xl font-mono font-bold tabular-nums mt-1">
                {formatCurrency(results.netProfit)}
              </p>
            </div>
            <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
              <p className="text-xs text-dm-muted">Return on Investment (ROI)</p>
              <p className="text-2xl font-mono font-bold text-dm-accent tabular-nums mt-1">
                {results.roi.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="bg-dm-surface border border-dm-border rounded-2xl p-5">
            <h2 className="text-sm font-bold text-dm-ink mb-3">Expense Breakdown</h2>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={results.breakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#2C3428' : '#E5EDE7'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#9BA392' : '#526054' }} width={56} />
                  <Tooltip />
                  <Bar dataKey="amount" name="Amount (INR)" fill={isDark ? '#E2B664' : '#218C52'} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Saved History */}
      <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-dm-border">
          <h2 className="font-bold text-base text-dm-ink">Saved Calculations</h2>
        </div>
        {calculations.length === 0 ? (
          <p className="p-6 text-sm text-dm-muted text-center">
            No saved profit calculations yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-dm-bg text-xs text-dm-muted">
                <tr>
                  <th className="text-left px-4 py-2.5">Crop</th>
                  <th className="text-left px-4 py-2.5">Area</th>
                  <th className="text-right px-4 py-2.5">Investment</th>
                  <th className="text-right px-4 py-2.5">Revenue</th>
                  <th className="text-right px-4 py-2.5">Net Profit</th>
                  <th className="text-right px-4 py-2.5">ROI</th>
                  <th className="text-left px-4 py-2.5">Date</th>
                  <th className="text-right px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-dm-border">
                {calculations.map((c) => (
                  <tr key={c.id} className="hover:bg-dm-bg">
                    <td className="px-4 py-3 font-semibold text-dm-ink">{c.cropName}</td>
                    <td className="px-4 py-3 text-dm-muted">
                      {c.landArea} {c.areaUnit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatCurrency(c.totalInvestment)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatCurrency(c.expectedRevenue)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${
                        c.netProfit >= 0 ? 'text-dm-accent' : 'text-[#DC2626]'
                      }`}
                    >
                      {formatCurrency(c.netProfit)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {c.roi.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-xs text-dm-muted">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="p-1.5 text-dm-muted hover:text-[#DC2626] cursor-pointer"
                        aria-label="Delete calculation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
