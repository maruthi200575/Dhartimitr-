import React from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, Sun } from 'lucide-react';

type SkyMood = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog';

function getSkyMood(condition?: string, rainProbability?: number): SkyMood {
  const c = (condition || '').toLowerCase();
  if (c.includes('thunder') || c.includes('storm')) return 'storm';
  if (c.includes('rain') || c.includes('shower') || c.includes('drizzle') || (rainProbability ?? 0) >= 65) {
    return 'rain';
  }
  if (c.includes('fog') || c.includes('mist') || c.includes('haze')) return 'fog';
  if (c.includes('overcast') || c.includes('mostly cloudy') || c.includes('cloudy')) return 'cloudy';
  return 'clear';
}

const SKY_GRADIENT: Record<SkyMood, string> = {
  clear:
    'bg-gradient-to-br from-[#135DA8] via-[#2D8CE0] to-[#68B7F5] dark:from-[#0C223D] dark:via-[#153A63] dark:to-[#1E4F82]',
  cloudy:
    'bg-gradient-to-br from-[#2B6496] via-[#4B85B8] to-[#7FB0D6] dark:from-[#12263A] dark:via-[#1E3B57] dark:to-[#2D5070]',
  rain:
    'bg-gradient-to-br from-[#224163] via-[#355C82] to-[#567EA3] dark:from-[#0F1E30] dark:via-[#182E47] dark:to-[#244363]',
  storm:
    'bg-gradient-to-br from-[#182B44] via-[#284263] to-[#3E5D82] dark:from-[#0A1320] dark:via-[#132236] dark:to-[#1E3552]',
  fog:
    'bg-gradient-to-br from-[#3F6280] via-[#5F829E] to-[#86A5BE] dark:from-[#152432] dark:via-[#223548] dark:to-[#324A61]',
};

export function WeatherConditionIcon({
  condition,
  className = 'w-5 h-5',
}: {
  condition?: string;
  className?: string;
}) {
  const c = (condition || '').toLowerCase();
  if (c.includes('thunder') || c.includes('storm')) {
    return <CloudLightning className={className} aria-hidden="true" />;
  }
  if (c.includes('drizzle')) {
    return <CloudDrizzle className={className} aria-hidden="true" />;
  }
  if (c.includes('rain') || c.includes('shower')) {
    return <CloudRain className={className} aria-hidden="true" />;
  }
  if (c.includes('fog') || c.includes('mist') || c.includes('haze')) {
    return <CloudFog className={className} aria-hidden="true" />;
  }
  if (c.includes('overcast') || c.includes('cloudy')) {
    return <Cloud className={className} aria-hidden="true" />;
  }
  if (c.includes('partly') || c.includes('fair') || c.includes('scattered')) {
    return <CloudSun className={className} aria-hidden="true" />;
  }
  return <Sun className={className} aria-hidden="true" />;
}

interface WeatherSkyCardProps {
  condition?: string;
  rainProbability?: number;
  className?: string;
  children: React.ReactNode;
}

export function WeatherSkyCard({
  condition,
  rainProbability,
  className = '',
  children,
}: WeatherSkyCardProps) {
  const uid = React.useId().replace(/:/g, '');
  const gradFarId = `dmCloudFar-${uid}`;
  const gradMidId = `dmCloudMid-${uid}`;
  const gradRainId = `dmCloudRain-${uid}`;
  const gradBaseId = `dmCloudBase-${uid}`;
  const mood = getSkyMood(condition, rainProbability);
  const isRainy = mood === 'rain' || mood === 'storm';
  const isBright = mood === 'clear';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl text-white border border-white/25 dark:border-[#3A5A7E]/60 shadow-[0_14px_34px_-18px_rgba(19,93,168,0.6)] ${SKY_GRADIENT[mood]} ${className}`}
    >
      {/* Realistic atmospheric sun / moon glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-14 -right-12 w-52 h-52 rounded-full blur-2xl ${
          isBright
            ? 'bg-[radial-gradient(circle,rgba(255,244,196,0.72)_0%,rgba(255,222,130,0.3)_42%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(191,219,254,0.32)_0%,rgba(147,197,253,0.12)_45%,transparent_74%)]'
            : isRainy
              ? 'bg-[radial-gradient(circle,rgba(186,214,242,0.22)_0%,transparent_70%)]'
              : 'bg-[radial-gradient(circle,rgba(255,252,240,0.45)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(191,219,254,0.22)_0%,transparent_70%)]'
        }`}
      />

      {/* Soft upper horizon haze */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/18 to-transparent dark:from-white/6"
      />

      {/* Layered realistic cumulus clouds (slow drift) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Far back cloud bank */}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="xMidYMax slice"
          className="absolute -top-2 -right-8 w-[125%] h-32 opacity-30 dark:opacity-18 dm-cloud-drift-slow"
        >
          <path
            d="M40 130 C45 96, 86 78, 120 90 C138 50, 200 38, 240 68 C265 44, 326 48, 348 80 C385 68, 428 92, 434 126 C468 122, 498 134, 515 152 L20 152 C14 142, 22 132, 40 130 Z"
            fill={`url(#${gradFarId})`}
          />
          <defs>
            <linearGradient id={gradFarId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#CFE6FA" stopOpacity="0.25" />
            </linearGradient>
          </defs>
        </svg>

        {/* Mid floating fluffy cumulus cloud */}
        <svg
          viewBox="0 0 360 120"
          className={`absolute top-5 right-4 w-56 sm:w-72 h-auto dm-cloud-drift ${
            isRainy ? 'opacity-45 dark:opacity-25' : 'opacity-65 dark:opacity-22'
          }`}
        >
          <path
            d="M42 88 C22 88, 12 72, 24 58 C24 38, 48 26, 70 36 C82 14, 124 10, 148 30 C166 22, 194 28, 202 48 C222 46, 242 58, 240 76 C252 78, 256 88, 242 88 Z"
            fill={isRainy ? `url(#${gradRainId})` : `url(#${gradMidId})`}
          />
          <defs>
            <linearGradient id={gradMidId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="65%" stopColor="#E6F2FC" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#A9CFF0" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={gradRainId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2ECF5" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#5D7D9E" stopOpacity="0.35" />
            </linearGradient>
          </defs>
        </svg>

        {/* Soft lower horizon cloud wisp */}
        <svg
          viewBox="0 0 500 100"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-16 opacity-25 dark:opacity-12"
        >
          <path
            d="M0 78 C60 44, 130 50, 185 68 C240 34, 325 36, 380 62 C425 46, 468 54, 500 68 L500 100 L0 100 Z"
            fill={`url(#${gradBaseId})`}
          />
          <defs>
            <linearGradient id={gradBaseId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#1B5FA3" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>

        {/* Subtle rainfall streaks when raining/stormy */}
        {isRainy && (
          <div className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(112deg,transparent,transparent_18px,rgba(255,255,255,0.45)_19px,rgba(255,255,255,0.45)_20px)]" />
        )}
      </div>

      {/* Gentle contrast scrim so white typography is always razor-sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D335B]/45 via-[#0E3F72]/12 to-transparent dark:from-[#071526]/60 dark:via-transparent"
      />

      {/* Foreground content */}
      <div className="relative z-10 flex flex-col justify-between h-full">
        {children}
      </div>
    </div>
  );
}
