import { CloudRain, Droplets, Wind, LocateFixed, CheckCircle2 } from 'lucide-react';
import { ErrorBanner } from '../../components/common/States.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import type { WeatherData } from '../../types/dartimitr.ts';
import { formatShortDate } from '../../utils/format.ts';

const DISTRICTS = [
  'Bengaluru Rural',
  'Bengaluru Urban',
  'Mandya',
  'Mysuru',
  'Kolar',
  'Chikkaballapur',
  'Tumakuru',
  'Davangere',
  'Haveri',
  'Dharwad',
  'Belagavi',
  'Bagalkot',
  'Raichur',
  'Ballari',
  'Hassan',
  'Shivamogga',
];

interface WeatherPageProps {
  weather: WeatherData | null;
  error: string | null;
  district: string;
  onDistrictChange: (d: string) => void;
  onUseLocation: () => void;
  onRetry: () => void;
}

export function WeatherPage({
  weather,
  error,
  district,
  onDistrictChange,
  onUseLocation,
  onRetry,
}: WeatherPageProps) {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">
            {t('weatherForecast')}
          </h1>
          <p className="text-sm text-dm-muted mt-1">
            Live weather and 5-day agricultural forecast sourced from Open-Meteo
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={district}
            onChange={(e) => onDistrictChange(e.target.value)}
            className="min-h-[40px] px-3 border border-dm-border bg-dm-surface rounded-xl text-sm"
          >
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onUseLocation}
            className="min-h-[40px] px-3.5 bg-dm-light hover:bg-[#D5ECDC] text-dm-accent rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
            GPS
          </button>
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={onRetry} />
      ) : !weather ? (
        <div className="h-48 rounded-2xl bg-dm-surface border border-dm-border animate-pulse" />
      ) : (
        <>
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-dm-dark dark:bg-gradient-to-br dark:from-[#1B261E] dark:via-[#151D17] dark:to-[#111612] dark:border dark:border-[#324030] text-white rounded-2xl p-6 dm-card-edge">
              <p className="text-xs text-[#EAF6EE] dark:text-[#C5BCA8]">
                {weather.location} · {weather.source}
              </p>
              <div className="mt-3 flex items-baseline gap-3">
                <span className="text-5xl font-bold font-mono tabular-nums dark:text-[#E5B869]">
                  {Math.round(weather.current.temperature)}°C
                </span>
                <span className="text-lg text-[#EAF6EE]">{weather.current.condition}</span>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 pt-4 border-t border-white/15 text-sm">
                <div>
                  <Droplets className="w-4 h-4 text-[#EAF6EE] mb-1" aria-hidden="true" />
                  <p className="text-[11px] text-[#EAF6EE]/80">{t('humidity')}</p>
                  <p className="font-mono font-bold tabular-nums">{weather.current.humidity}%</p>
                </div>
                <div>
                  <CloudRain className="w-4 h-4 text-[#EAF6EE] mb-1" aria-hidden="true" />
                  <p className="text-[11px] text-[#EAF6EE]/80">{t('rainChance')}</p>
                  <p className="font-mono font-bold tabular-nums">{weather.current.rainProbability}%</p>
                </div>
                <div>
                  <Wind className="w-4 h-4 text-[#EAF6EE] mb-1" aria-hidden="true" />
                  <p className="text-[11px] text-[#EAF6EE]/80">{t('wind')}</p>
                  <p className="font-mono font-bold tabular-nums">{weather.current.windSpeed} km/h</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-dm-surface border border-dm-border rounded-2xl p-6">
              <h2 className="text-lg font-bold text-dm-ink">Crop-Specific Weather Advisory</h2>
              <p className="text-sm font-semibold text-dm-accent mt-1">
                {weather.advisory.headline}
              </p>
              <ul className="mt-4 space-y-3">
                {weather.advisory.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-dm-muted">
                    <CheckCircle2 className="w-4 h-4 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="leading-relaxed">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-dm-border">
              <h2 className="font-bold text-base text-dm-ink">Five-Day Forecast</h2>
            </div>
            <div className="grid sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-dm-border">
              {weather.forecast.map((day) => (
                <div key={day.date} className="p-4 flex sm:flex-col justify-between sm:justify-start items-center sm:items-start gap-2">
                  <div>
                    <p className="text-sm font-semibold text-dm-ink">
                      {formatShortDate(day.date)}
                    </p>
                    <p className="text-xs text-dm-muted">{day.condition}</p>
                  </div>
                  <div className="text-right sm:text-left sm:mt-2">
                    <p className="font-mono font-bold text-sm text-dm-ink tabular-nums">
                      {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°C
                    </p>
                    <p className="text-xs text-dm-accent-soft font-mono tabular-nums mt-0.5">
                      Rain {day.rainProbability}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
