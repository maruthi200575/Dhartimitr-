import React, { useEffect, useState } from 'react';
import {
  Cog,
  Droplets,
  FlaskConical,
  Leaf,
  ShieldCheck,
  Snowflake,
  Sprout,
  Store,
  Tractor,
  Wrench,
} from 'lucide-react';
import { extractDirectImageUrl } from '../../utils/format.ts';

interface ServiceVisualProps {
  categorySlug?: string;
  imageUrl?: string | null;
  alt: string;
  className?: string;
}

const CATEGORY_ICON_MAP: Record<string, React.ReactNode> = {
  'seed-shops': <Sprout className="w-8 h-8" aria-hidden="true" />,
  'fertilizer-shops': <Leaf className="w-8 h-8" aria-hidden="true" />,
  'pesticide-shops': <ShieldCheck className="w-8 h-8" aria-hidden="true" />,
  'tractor-rentals': <Tractor className="w-8 h-8" aria-hidden="true" />,
  'machinery-rentals': <Cog className="w-8 h-8" aria-hidden="true" />,
  'soil-testing-labs': <FlaskConical className="w-8 h-8" aria-hidden="true" />,
  'irrigation-equipment': <Droplets className="w-8 h-8" aria-hidden="true" />,
  'cold-storage': <Snowflake className="w-8 h-8" aria-hidden="true" />,
  'equipment-stores': <Wrench className="w-8 h-8" aria-hidden="true" />,
};

export function ServiceVisual({
  categorySlug,
  imageUrl,
  alt,
  className = 'w-full h-full object-cover',
}: ServiceVisualProps) {
  const [failed, setFailed] = useState(false);
  const src = extractDirectImageUrl(imageUrl);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    const icon = (categorySlug && CATEGORY_ICON_MAP[categorySlug]) || (
      <Store className="w-8 h-8" aria-hidden="true" />
    );
    return (
      <div className="w-full h-full bg-dm-light flex flex-col items-center justify-center gap-1.5 text-dm-accent/80 select-none">
        {icon}
      </div>
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
