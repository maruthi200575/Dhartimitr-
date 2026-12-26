import { CloudRain, Droplets, Wind, LocateFixed, CheckCircle2 } from 'lucide-react';
import { ErrorBanner } from '../../components/common/States.tsx';
import { WeatherConditionIcon, WeatherSkyCard } from '../../components/common/WeatherSkyCard.tsx';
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
            <WeatherSkyCard
              condition={weather.current.condition}
              rainProbability={weather.current.rainProbability}
              className="lg:col-span-5 p-6"
            >
              <div className="flex flex-col justify-between h-full gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-sky-50/95 font-medium drop-shadow-xs">
                      {weather.location} · {weather.source}
                    </p>
                    <div className="mt-3 flex flex-wrap items-baseline gap-3">
                      <span className="text-5xl font-bold font-mono tabular-nums drop-shadow-sm">
                        {Math.round(weather.current.temperature)}°C
                      </span>
                      <span className="text-lg text-sky-50 font-medium drop-shadow-xs">
                        {weather.current.condition}
                      </span>
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/18 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
                    <WeatherConditionIcon
                      condition={weather.current.condition}
                      className="w-7 h-7 text-amber-100 drop-shadow-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/25 text-sm">
                  <div>
                    <Droplets className="w-4 h-4 text-sky-100 mb-1" aria-hidden="true" />
                    <p className="text-[11px] text-sky-100/85">{t('humidity')}</p>
                    <p className="font-mono font-bold tabular-nums drop-shadow-xs">{weather.current.humidity}%</p>
                  </div>
                  <div>
                    <CloudRain className="w-4 h-4 text-sky-100 mb-1" aria-hidden="true" />
                    <p className="text-[11px] text-sky-100/85">{t('rainChance')}</p>
                    <p className="font-mono font-bold tabular-nums drop-shadow-xs">{weather.current.rainProbability}%</p>
                  </div>
                  <div>
                    <Wind className="w-4 h-4 text-sky-100 mb-1" aria-hidden="true" />
                    <p className="text-[11px] text-sky-100/85">{t('wind')}</p>
                    <p className="font-mono font-bold tabular-nums drop-shadow-xs">{weather.current.windSpeed} km/h</p>
                  </div>
                </div>
              </div>
            </WeatherSkyCard>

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
            <div className="grid sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-dm-border bg-gradient-to-b from-sky-50/80 to-dm-surface dark:from-[#12263A]/60 dark:to-dm-surface">
              {weather.forecast.map((day) => (
                <div key={day.date} className="p-4 flex sm:flex-col justify-between sm:justify-start items-center sm:items-start gap-2">
                  <div className="flex items-center sm:items-start gap-2.5 sm:flex-col sm:gap-1.5">
                    <div className="w-8 h-8 rounded-xl bg-sky-100/90 dark:bg-sky-900/50 text-sky-700 dark:text-sky-200 flex items-center justify-center shrink-0">
                      <WeatherConditionIcon condition={day.condition} className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-dm-ink">
                        {formatShortDate(day.date)}
                      </p>
                      <p className="text-xs text-dm-muted">{day.condition}</p>
                    </div>
                  </div>
                  <div className="text-right sm:text-left sm:mt-2">
                    <p className="font-mono font-bold text-sm text-dm-ink tabular-nums">
                      {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°C
                    </p>
                    <p className="text-xs text-sky-700 dark:text-sky-300 font-mono tabular-nums mt-0.5">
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
