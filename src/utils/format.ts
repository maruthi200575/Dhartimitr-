export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export async function compressImageToDataUrl(
  file: File,
  maxDim = 1024,
  quality = 0.88,
): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP image.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image is too large. Please select an image under 10 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be loaded as an image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const CROP_IMAGE_FALLBACKS: Record<string, string> = {
  rice: '/src/assets/images/crop_rice_paddy_1798057153394.jpg',
  tomato: '/src/assets/images/crop_tomato_vine_1798057152215.jpg',
  maize: '/src/assets/images/crop_maize_stalk_1798057152826.jpg',
  cotton: '/src/assets/images/crop_cotton_plant_1798057152111.jpg',
  ragi: '/src/assets/images/crop_ragi_millet_1798057152879.jpg',
};

/** Unwraps pasted Google Images result links (/imgres?imgurl=...) into the actual direct image URL. */
export function extractDirectImageUrl(raw?: string | null): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (value.startsWith('data:image/') || (value.startsWith('/') && !value.startsWith('//'))) {
    return value;
  }
  try {
    const parsed = new URL(value);
    if (
      parsed.hostname.includes('google.') &&
      parsed.pathname === '/imgres' &&
      parsed.searchParams.has('imgurl')
    ) {
      const inner = (parsed.searchParams.get('imgurl') || '').trim();
      const innerUrl = new URL(inner);
      if (innerUrl.protocol === 'https:' || innerUrl.protocol === 'http:') {
        return innerUrl.toString();
      }
    }
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return value;
    }
    return '';
  } catch {
    return value;
  }
}
