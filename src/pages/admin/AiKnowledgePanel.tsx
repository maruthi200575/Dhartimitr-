import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  MessageSquareText,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { useToast } from '../../components/common/Toast.tsx';
import type {
  AiQuickFaq,
  Crop,
  CropDisease,
  DiseaseReferenceEntry,
  DiseaseReferencePhoto,
  Language,
} from '../../types/dartimitr.ts';
import { compressImageToDataUrl, extractDirectImageUrl } from '../../utils/format.ts';

interface AiKnowledgePanelProps {
  crops: Crop[];
  diseases: CropDisease[];
}

const LANG_OPTIONS: Array<{ value: Language; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'kn', label: 'Kannada' },
  { value: 'hi', label: 'Hindi' },
  { value: 'mr', label: 'Marathi' },
  { value: 'te', label: 'Telugu' },
];

const EMPTY_FAQ = {
  cropSlug: 'general' as AiQuickFaq['cropSlug'],
  language: 'en' as Language,
  question: '',
  keywordsText: '',
  answer: '',
  followUpsText: '',
  isActive: true,
};

export function AiKnowledgePanel({ crops, diseases }: AiKnowledgePanelProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [subTab, setSubTab] = useState<'references' | 'faqs'>('references');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [references, setReferences] = useState<Record<string, DiseaseReferenceEntry>>({});
  const [faqs, setFaqs] = useState<AiQuickFaq[]>([]);

  // Disease reference editor state
  const [selectedCropSlug, setSelectedCropSlug] = useState<string>(crops[0]?.slug ?? 'rice');
  const [selectedDiseaseSlug, setSelectedDiseaseSlug] = useState<string>('');
  const [visualCue, setVisualCue] = useState('');
  const [photos, setPhotos] = useState<DiseaseReferencePhoto[]>([]);
  const [photoUrlDraft, setPhotoUrlDraft] = useState('');
  const [photoCaptionDraft, setPhotoCaptionDraft] = useState('');

  // Instant FAQ editor state
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqForm, setFaqForm] = useState(EMPTY_FAQ);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await authFetch('/api/admin/ai-knowledge');
        if (!res.ok) throw new Error('Could not load AI knowledge settings.');
        const data = (await res.json()) as {
          references?: Record<string, DiseaseReferenceEntry>;
          faqs?: AiQuickFaq[];
        };
        if (!active) return;
        setReferences(data.references ?? {});
        setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
      } catch (err) {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Failed to load AI knowledge.', 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load().catch(() => {});
    return () => {
      active = false;
    };
  }, [showToast]);

  const cropBySlug = useMemo(() => new Map(crops.map((c) => [c.slug, c])), [crops]);

  useEffect(() => {
    if (crops.length > 0 && !cropBySlug.has(selectedCropSlug)) {
      setSelectedCropSlug(crops[0].slug);
    }
  }, [crops, cropBySlug, selectedCropSlug]);

  const filteredDiseases = useMemo(() => {
    const crop = cropBySlug.get(selectedCropSlug);
    if (!crop) return [];
    return diseases.filter((d) => d.cropId === crop.id);
  }, [cropBySlug, diseases, selectedCropSlug]);

  const activeDisease = useMemo(
    () =>
      filteredDiseases.find((d) => d.slug === selectedDiseaseSlug) ?? filteredDiseases[0] ?? null,
    [filteredDiseases, selectedDiseaseSlug],
  );

  useEffect(() => {
    if (!activeDisease) {
      setVisualCue('');
      setPhotos([]);
      return;
    }
    if (activeDisease.slug !== selectedDiseaseSlug) {
      setSelectedDiseaseSlug(activeDisease.slug);
    }
    const existing = references[activeDisease.slug.toLowerCase()];
    setVisualCue(existing?.visualCue ?? '');
    setPhotos(existing?.photos ?? []);
    setPhotoUrlDraft('');
    setPhotoCaptionDraft('');
  }, [activeDisease, references, selectedDiseaseSlug]);

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (photos.length >= 2) {
      showToast('Up to 2 reference photos are allowed per disease.', 'info');
      return;
    }
    try {
      // Compact 480px JPEG thumbnail keeps database reads and comparison cards fast
      const compressed = await compressImageToDataUrl(file, 480, 0.78);
      setPhotos((prev) => [
        ...prev,
        { imageUrl: compressed, caption: photoCaptionDraft.trim().slice(0, 140) },
      ]);
      setPhotoCaptionDraft('');
      showToast('Sample photo added. Click Save Reference to apply.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid photo file.', 'error');
    }
  };

  const handleAddPhotoUrl = () => {
    const cleaned = extractDirectImageUrl(photoUrlDraft);
    if (!cleaned) {
      showToast('Paste a direct https:// image URL or upload a photo.', 'error');
      return;
    }
    if (photos.length >= 2) {
      showToast('Up to 2 reference photos are allowed per disease.', 'info');
      return;
    }
    setPhotos((prev) => [
      ...prev,
      { imageUrl: cleaned, caption: photoCaptionDraft.trim().slice(0, 140) },
    ]);
    setPhotoUrlDraft('');
    setPhotoCaptionDraft('');
  };

  const handleSaveReference = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDisease) return;
    setSaving(true);
    try {
      const res = await authFetch(
        `/api/admin/ai-knowledge/reference/${encodeURIComponent(activeDisease.slug)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            cropSlug: selectedCropSlug,
            diseaseName: activeDisease.name,
            visualCue: visualCue.trim(),
            photos,
          }),
        },
      );
      const data = (await res.json().catch(() => ({}))) as {
        references?: Record<string, DiseaseReferenceEntry>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not save disease reference.');
      setReferences(data.references ?? {});
      showToast(`Saved visual reference for ${activeDisease.name}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearReference = async () => {
    if (!activeDisease) return;
    setSaving(true);
    try {
      const res = await authFetch(
        `/api/admin/ai-knowledge/reference/${encodeURIComponent(activeDisease.slug)}`,
        { method: 'DELETE' },
      );
      const data = (await res.json().catch(() => ({}))) as {
        references?: Record<string, DiseaseReferenceEntry>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not clear reference.');
      setReferences(data.references ?? {});
      setVisualCue('');
      setPhotos([]);
      showToast(`Cleared reference for ${activeDisease.name}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const parseCsvList = (raw: string, limit: number): string[] =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .slice(0, limit);

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        cropSlug: faqForm.cropSlug,
        language: faqForm.language,
        question: faqForm.question.trim(),
        keywords: parseCsvList(faqForm.keywordsText, 12),
        answer: faqForm.answer.trim(),
        followUps: parseCsvList(faqForm.followUpsText, 3),
        isActive: faqForm.isActive,
      };
      const url = editingFaqId
        ? `/api/admin/ai-knowledge/faqs/${encodeURIComponent(editingFaqId)}`
        : '/api/admin/ai-knowledge/faqs';
      const res = await authFetch(url, {
        method: editingFaqId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { faqs?: AiQuickFaq[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not save FAQ.');
      setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
      setEditingFaqId(null);
      setFaqForm(EMPTY_FAQ);
      showToast(editingFaqId ? 'Instant FAQ updated.' : 'Instant FAQ added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFaq = async (faq: AiQuickFaq) => {
    try {
      const res = await authFetch(`/api/admin/ai-knowledge/faqs/${encodeURIComponent(faq.id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          cropSlug: faq.cropSlug,
          language: faq.language,
          question: faq.question,
          keywords: faq.keywords,
          answer: faq.answer,
          followUps: faq.followUps,
          isActive: !faq.isActive,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { faqs?: AiQuickFaq[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update FAQ.');
      setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Toggle failed.', 'error');
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/ai-knowledge/faqs/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = (await res.json().catch(() => ({}))) as { faqs?: AiQuickFaq[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not delete FAQ.');
      setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
      if (editingFaqId === id) {
        setEditingFaqId(null);
        setFaqForm(EMPTY_FAQ);
      }
      showToast('Instant FAQ removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const referenceCount = Object.values(references).filter(
    (entry) => (entry.photos?.length ?? 0) > 0 || Boolean(entry.visualCue?.trim()),
  ).length;

  return (
    <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-dm-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base text-dm-ink">
            AI Knowledge &amp; Reference Photos
          </h3>
          <p className="text-xs text-dm-muted mt-0.5">
            Add sample leaf photos and distinguishing text cues for visual comparison cards, plus verified instant FAQs for faster chatbot replies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('references')}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
              subTab === 'references'
                ? 'bg-dm-primary text-white border-dm-primary'
                : 'bg-dm-bg text-dm-ink border-dm-border hover:bg-dm-light'
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reference Photos ({referenceCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('faqs')}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
              subTab === 'faqs'
                ? 'bg-dm-primary text-white border-dm-primary'
                : 'bg-dm-bg text-dm-ink border-dm-border hover:bg-dm-light'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Instant FAQs ({faqs.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <p className="p-6 text-sm text-dm-muted">Loading AI knowledge settings…</p>
      ) : subTab === 'references' ? (
        <div className="p-5 space-y-5">
          {/* 6 Crop filter pills */}
          <div className="flex flex-wrap gap-2">
            {crops.map((crop) => (
              <button
                key={crop.slug}
                type="button"
                onClick={() => {
                  setSelectedCropSlug(crop.slug);
                  setSelectedDiseaseSlug('');
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  selectedCropSlug === crop.slug
                    ? 'bg-dm-dark text-white border-dm-dark'
                    : 'bg-dm-bg text-dm-ink border-dm-border hover:bg-dm-light'
                }`}
              >
                {crop.nameEn.split(' ')[0]}
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-start">
            {/* Diseases list for selected crop */}
            <div className="lg:col-span-4 border border-dm-border rounded-xl overflow-hidden divide-y divide-dm-border">
              {filteredDiseases.length === 0 ? (
                <p className="p-4 text-xs text-dm-muted">No diseases found for this crop.</p>
              ) : (
                filteredDiseases.map((disease) => {
                  const ref = references[disease.slug.toLowerCase()];
                  const photoCount = ref?.photos?.length ?? 0;
                  const hasCue = Boolean(ref?.visualCue?.trim());
                  const isSelected = activeDisease?.slug === disease.slug;
                  return (
                    <button
                      key={disease.id}
                      type="button"
                      onClick={() => setSelectedDiseaseSlug(disease.slug)}
                      className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-dm-light' : 'hover:bg-dm-bg'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-dm-ink truncate">
                          {disease.name}
                        </span>
                        {(photoCount > 0 || hasCue) && (
                          <span className="text-[11px] font-medium text-dm-accent shrink-0">
                            {photoCount} photo{photoCount === 1 ? '' : 's'}
                            {hasCue ? ' · cue' : ''}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-dm-muted truncate mt-0.5">{disease.slug}</p>
                    </button>
                  );
                })
              )}
            </div>

            {/* Editor for active disease */}
            <form
              onSubmit={handleSaveReference}
              className="lg:col-span-8 bg-dm-bg border border-dm-border rounded-xl p-4 space-y-4"
            >
              {!activeDisease ? (
                <p className="text-sm text-dm-muted">Select a disease to add photos and cues.</p>
              ) : (
                <>
                  <div>
                    <h4 className="font-bold text-sm text-dm-ink">{activeDisease.name}</h4>
                    <p className="text-xs text-dm-muted mt-0.5">{activeDisease.symptoms}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-dm-ink mb-1.5">
                      Key Distinguishing Visual Cue (sent to AI)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={320}
                      value={visualCue}
                      onChange={(e) => setVisualCue(e.target.value)}
                      placeholder="Example: Diamond-shaped grey lesions with dark brown borders — unlike Brown Spot's round dots."
                      className="w-full px-3 py-2 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-dm-ink">
                        Sample Reference Photos ({photos.length}/2)
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleUploadPhoto}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={photos.length >= 2}
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[34px] px-3 rounded-lg bg-dm-surface border border-dm-border hover:bg-dm-light text-dm-accent text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Upload Photo</span>
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-12 gap-2">
                      <input
                        value={photoUrlDraft}
                        onChange={(e) => setPhotoUrlDraft(e.target.value)}
                        placeholder="Or paste direct https:// photo URL"
                        className="sm:col-span-6 min-h-[38px] px-3 border border-dm-border rounded-xl text-xs bg-dm-surface text-dm-ink"
                      />
                      <input
                        value={photoCaptionDraft}
                        onChange={(e) => setPhotoCaptionDraft(e.target.value)}
                        maxLength={140}
                        placeholder="Short caption (optional)"
                        className="sm:col-span-4 min-h-[38px] px-3 border border-dm-border rounded-xl text-xs bg-dm-surface text-dm-ink"
                      />
                      <button
                        type="button"
                        disabled={photos.length >= 2 || !photoUrlDraft.trim()}
                        onClick={handleAddPhotoUrl}
                        className="sm:col-span-2 min-h-[38px] px-3 rounded-xl bg-dm-surface border border-dm-border hover:bg-dm-light text-dm-ink text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        Add URL
                      </button>
                    </div>

                    {photos.length > 0 && (
                      <div className="grid sm:grid-cols-2 gap-3 pt-1">
                        {photos.map((photo, idx) => (
                          <div
                            key={`${photo.imageUrl.slice(0, 32)}-${idx}`}
                            className="bg-dm-surface border border-dm-border rounded-xl overflow-hidden"
                          >
                            <div className="relative h-36 bg-[#EFF4F0]">
                              <img
                                src={photo.imageUrl}
                                alt={photo.caption || activeDisease.name}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setPhotos((prev) => prev.filter((_, pIdx) => pIdx !== idx))
                                }
                                aria-label="Remove reference photo"
                                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="px-3 py-2 text-xs text-dm-muted truncate">
                              {photo.caption || 'Reference leaf sample'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dm-border">
                    {references[activeDisease.slug.toLowerCase()] &&
                    ((references[activeDisease.slug.toLowerCase()].photos?.length ?? 0) > 0 ||
                      Boolean(references[activeDisease.slug.toLowerCase()].visualCue?.trim())) ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleClearReference}
                        className="min-h-[38px] px-3.5 rounded-xl bg-dm-danger-bg text-dm-danger-text text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Clear Reference</span>
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[38px] px-4 rounded-xl bg-dm-dark hover:bg-dm-dark-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{saving ? 'Saving…' : 'Save Reference'}</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      ) : (
        <div className="p-5 space-y-5">
          {/* Add / Edit FAQ form */}
          <form
            onSubmit={handleSaveFaq}
            className="bg-dm-bg border border-dm-border rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-sm text-dm-ink">
                {editingFaqId ? 'Edit Instant FAQ' : 'Add Instant Chatbot FAQ'}
              </h4>
              {editingFaqId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFaqId(null);
                    setFaqForm(EMPTY_FAQ);
                  }}
                  className="text-xs font-semibold text-dm-muted hover:text-dm-ink cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <select
                value={faqForm.cropSlug}
                onChange={(e) =>
                  setFaqForm({ ...faqForm, cropSlug: e.target.value as AiQuickFaq['cropSlug'] })
                }
                className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink"
              >
                <option value="general">All 6 Crops (General)</option>
                <option value="rice">Rice</option>
                <option value="tomato">Tomato</option>
                <option value="maize">Maize</option>
                <option value="cotton">Cotton</option>
                <option value="ragi">Ragi</option>
                <option value="sugarcane">Sugarcane</option>
              </select>

              <select
                value={faqForm.language}
                onChange={(e) =>
                  setFaqForm({ ...faqForm, language: e.target.value as Language })
                }
                className="min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink"
              >
                {LANG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 px-3 min-h-[40px] border border-dm-border rounded-xl bg-dm-surface text-xs font-medium text-dm-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={faqForm.isActive}
                  onChange={(e) => setFaqForm({ ...faqForm, isActive: e.target.checked })}
                />
                <span>Active for farmers</span>
              </label>
            </div>

            <input
              required
              minLength={3}
              maxLength={220}
              value={faqForm.question}
              onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
              placeholder="Common farmer question (e.g. How to control rice blast early?)"
              className="w-full min-h-[40px] px-3 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink"
            />

            <input
              value={faqForm.keywordsText}
              onChange={(e) => setFaqForm({ ...faqForm, keywordsText: e.target.value })}
              placeholder="Trigger keywords separated by commas (e.g. rice blast, paddy blast, diamond spot)"
              className="w-full min-h-[40px] px-3 border border-dm-border rounded-xl text-xs bg-dm-surface text-dm-ink"
            />

            <textarea
              required
              minLength={5}
              maxLength={1200}
              rows={3}
              value={faqForm.answer}
              onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
              placeholder="Verified short farmer-friendly answer returned instantly without waiting on AI..."
              className="w-full px-3 py-2 border border-dm-border rounded-xl text-sm bg-dm-surface text-dm-ink"
            />

            <div className="flex flex-wrap items-center gap-3">
              <input
                value={faqForm.followUpsText}
                onChange={(e) => setFaqForm({ ...faqForm, followUpsText: e.target.value })}
                placeholder="Optional 3 follow-up chips (comma-separated)"
                className="flex-1 min-w-[220px] min-h-[40px] px-3 border border-dm-border rounded-xl text-xs bg-dm-surface text-dm-ink"
              />
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-4 rounded-xl bg-dm-dark hover:bg-dm-dark-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{editingFaqId ? 'Update FAQ' : 'Add FAQ'}</span>
              </button>
            </div>
          </form>

          {/* Existing FAQs list */}
          <div className="border border-dm-border rounded-xl overflow-hidden divide-y divide-dm-border">
            {faqs.length === 0 ? (
              <p className="p-5 text-sm text-dm-muted text-center">
                No instant FAQs added yet. Add common questions above for immediate answers.
              </p>
            ) : (
              faqs.map((faq) => (
                <div
                  key={faq.id}
                  className="px-4 py-3.5 flex flex-wrap items-start justify-between gap-3 bg-dm-surface"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-dm-muted">
                      <span className="font-semibold uppercase text-dm-accent">{faq.cropSlug}</span>
                      <span>·</span>
                      <span className="uppercase">{faq.language}</span>
                      <span>·</span>
                      <span>{faq.isActive ? 'Active' : 'Paused'}</span>
                    </div>
                    <p className="text-sm font-semibold text-dm-ink">{faq.question}</p>
                    <p className="text-xs text-dm-muted line-clamp-2">{faq.answer}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleFaq(faq)}
                      className="px-2.5 py-1.5 rounded-lg border border-dm-border text-[11px] font-semibold text-dm-ink hover:bg-dm-bg cursor-pointer"
                    >
                      {faq.isActive ? 'Pause' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFaqId(faq.id);
                        setFaqForm({
                          cropSlug: faq.cropSlug,
                          language: faq.language,
                          question: faq.question,
                          keywordsText: faq.keywords.join(', '),
                          answer: faq.answer,
                          followUpsText: faq.followUps.join(', '),
                          isActive: faq.isActive,
                        });
                      }}
                      className="p-1.5 text-dm-accent hover:bg-dm-light rounded-lg cursor-pointer"
                      aria-label="Edit FAQ"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(faq.id)}
                      className="p-1.5 text-dm-danger-text hover:bg-dm-danger-bg rounded-lg cursor-pointer"
                      aria-label="Delete FAQ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
