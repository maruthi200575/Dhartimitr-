import { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import { CROP_IMAGE_FALLBACKS, extractDirectImageUrl } from '../../utils/format.ts';

interface CropVisualProps {
  slug: string;
  name: string;
  imageUrl?: string | null;
  className?: string;
}

export function CropVisual({ slug, name, imageUrl, className = 'aspect-[4/3]' }: CropVisualProps) {
  const [failed, setFailed] = useState(false);
  const customSrc = extractDirectImageUrl(imageUrl);
  const src = customSrc || CROP_IMAGE_FALLBACKS[slug] || '';

  // Reset error state whenever image URL changes so edited/new URLs immediately display
  useEffect(() => {
    setFailed(false);
  }, [src]);

  // Show SVG illustration only when no image URL is available or when loading failed
  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#EAF6EE] via-[#D8EEDF] to-[#CBE6D4] dark:from-[#1B261E] dark:via-[#161D17] dark:to-[#111612] flex items-center justify-center ${className}`}
        role="img"
        aria-label={name}
      >
        <svg viewBox="0 0 220 150" className="w-full h-full max-w-[220px]" fill="none" aria-hidden="true">
          <path d="M84 142L96 28" stroke="#145C38" className="dark:stroke-[#5E9370]" strokeWidth="7" strokeLinecap="round" />
          <path d="M116 144L114 22" stroke="#218C52" className="dark:stroke-[#E2B664]" strokeWidth="8" strokeLinecap="round" />
          <path d="M142 140L132 42" stroke="#1B7A47" className="dark:stroke-[#6FA480]" strokeWidth="6" strokeLinecap="round" />
          <line x1="89" y1="98" x2="97" y2="99" stroke="#EAF6EE" strokeWidth="2.5" />
          <line x1="92" y1="68" x2="100" y2="69" stroke="#EAF6EE" strokeWidth="2.5" />
          <line x1="110" y1="106" x2="120" y2="106" stroke="#EAF6EE" strokeWidth="2.5" />
          <line x1="110" y1="76" x2="120" y2="76" stroke="#EAF6EE" strokeWidth="2.5" />
          <line x1="110" y1="48" x2="119" y2="48" stroke="#EAF6EE" strokeWidth="2.5" />
          <path d="M114 42C94 26 70 28 52 44" stroke="#218C52" className="dark:stroke-[#E2B664]" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M114 54C138 36 164 40 182 58" stroke="#145C38" className="dark:stroke-[#5E9370]" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M96 48C78 44 62 56 50 74" stroke="#2B9B5E" className="dark:stroke-[#7BB08A]" strokeWidth="3" strokeLinecap="round" />
          <path d="M132 62C152 58 172 68 186 84" stroke="#218C52" className="dark:stroke-[#C99A4E]" strokeWidth="3" strokeLinecap="round" />
          <circle cx="110" cy="144" r="32" fill="#218C52" fillOpacity="0.08" />
        </svg>
        {slug !== 'sugarcane' && (
          <Sprout className="absolute bottom-3 right-3 w-5 h-5 text-dm-accent/50" aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-dm-light ${className}`}>
      <img
        key={src}
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
