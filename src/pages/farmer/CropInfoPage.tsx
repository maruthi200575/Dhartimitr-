import { useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { CropVisual } from '../../components/common/CropVisual.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import type { Crop, CropDisease } from '../../types/dartimitr.ts';
import { getCropDisplayName } from '../../utils/i18n.ts';

interface CropInfoPageProps {
  crops: Crop[];
}

export function CropInfoPage({ crops }: CropInfoPageProps) {
  const { language, t } = useLanguage();
  const [selectedSlug, setSelectedSlug] = useState(crops[0]?.slug || 'rice');
  const [diseases, setDiseases] = useState<CropDisease[]>([]);
  const [loading, setLoading] = useState(false);

  const activeCrop = crops.find((c) => c.slug === selectedSlug) ?? crops[0];

  useEffect(() => {
    if (crops.length > 0 && !crops.some((c) => c.slug === selectedSlug)) {
      setSelectedSlug(crops[0].slug);
    }
  }, [crops, selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/public/crops/${selectedSlug}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { diseases: [] }))
      .then((data: { diseases?: CropDisease[] }) => {
        if (!cancelled) setDiseases(data.diseases ?? []);
      })
      .catch(() => {
        if (!cancelled) setDiseases([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  if (!activeCrop) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">{t('cropInfo')}</h1>
        <p className="text-sm text-dm-muted mt-1">
          Agronomic guides and verified disease references for DhartiMitr&apos;s {crops.length} supported crops
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {crops.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => setSelectedSlug(c.slug)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSlug === c.slug
                ? 'bg-dm-primary border-dm-accent-soft text-white'
                : 'bg-dm-surface border-dm-border text-dm-ink hover:bg-dm-light'
            }`}
          >
            {getCropDisplayName(c, language)}
          </button>
        ))}
      </div>

      <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden grid lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5">
          <CropVisual
            slug={activeCrop.slug}
            name={activeCrop.nameEn}
            imageUrl={activeCrop.imageUrl}
            className="h-64 lg:h-full"
          />
        </div>
        <div className="lg:col-span-7 p-6 space-y-4">
          <div>
            <p className="text-xs italic text-dm-muted">{activeCrop.scientificName}</p>
            <h2 className="text-2xl font-bold text-dm-ink">
              {getCropDisplayName(activeCrop, language)}
            </h2>
            <p className="text-sm text-dm-muted mt-2 leading-relaxed">
              {activeCrop.description}
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-sm pt-2 border-t border-dm-border">
            <div>
              <span className="text-xs text-dm-muted">Ideal Season</span>
              <p className="font-semibold text-dm-ink">{activeCrop.idealSeason}</p>
            </div>
            <div>
              <span className="text-xs text-dm-muted">Harvest Window</span>
              <p className="font-semibold text-dm-ink">{activeCrop.harvestDays}</p>
            </div>
            <div>
              <span className="text-xs text-dm-muted">Soil Type</span>
              <p className="font-semibold text-dm-ink">{activeCrop.soilType}</p>
            </div>
            <div>
              <span className="text-xs text-dm-muted">Water Requirement</span>
              <p className="font-semibold text-dm-ink">{activeCrop.waterRequirement}</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-dm-light text-sm text-dm-accent">
            <strong>Growing Guide:</strong> {activeCrop.growingGuide}
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <h3 className="text-lg font-bold text-dm-ink">
          Known Diseases & Conditions ({diseases.length})
        </h3>
        {loading ? (
          <div className="text-sm text-dm-muted">Loading disease catalogue...</div>
        ) : diseases.length === 0 ? (
          <div className="bg-dm-surface border border-dm-border rounded-2xl p-6 text-sm text-dm-muted">
            No disease entries have been added for {getCropDisplayName(activeCrop, language)} yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {diseases.map((d) => (
              <div
                key={d.id}
                className="bg-dm-surface border border-dm-border rounded-2xl p-5 space-y-2.5 text-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-dm-ink flex items-center gap-2">
                    {d.isHealthy ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0" />
                    )}
                    <span>{d.name}</span>
                  </h4>
                  <span className="text-xs capitalize text-dm-muted font-medium">
                    {d.severity}
                  </span>
                </div>
                <p className="text-dm-muted leading-relaxed">
                  <strong className="text-dm-ink">Symptoms:</strong> {d.symptoms}
                </p>
                <p className="text-dm-muted leading-relaxed">
                  <strong className="text-dm-accent">Organic:</strong> {d.organicTreatment}
                </p>
                <p className="text-dm-muted leading-relaxed">
                  <strong className="text-dm-ink">Prevention:</strong> {d.prevention}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
