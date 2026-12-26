import { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, Search, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type { Scheme } from '../../types/dartimitr.ts';
import { formatDate } from '../../utils/format.ts';

interface SchemesPageProps {
  schemes: Scheme[];
  savedSchemeIds: number[];
  onSavedChanged: () => Promise<void>;
}

export function SchemesPage({
  schemes,
  savedSchemeIds,
  onSavedChanged,
}: SchemesPageProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [scope, setScope] = useState<'all' | 'karnataka' | 'central' | 'saved'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return schemes.filter((s) => {
      if (scope === 'karnataka' && s.scope !== 'karnataka') return false;
      if (scope === 'central' && s.scope !== 'central') return false;
      if (scope === 'saved' && !savedSchemeIds.includes(s.id)) return false;
      if (
        search &&
        !s.name.toLowerCase().includes(search.toLowerCase()) &&
        !s.description.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [schemes, scope, search, savedSchemeIds]);

  const toggleSave = async (schemeId: number) => {
    try {
      const res = await authFetch(`/api/farmer/saved/schemes/${schemeId}`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { saved: boolean };
      showToast(data.saved ? 'Scheme saved.' : 'Removed from saved schemes.', 'info');
      await onSavedChanged();
    } catch {
      showToast('Could not update saved scheme.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">{t('schemes')}</h1>
        <p className="text-sm text-dm-muted mt-1">
          Official Karnataka and Central government agricultural welfare programs
        </p>
      </div>

      <div className="bg-dm-surface border border-dm-border rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-1 p-1 bg-dm-bg border border-dm-border rounded-xl overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'karnataka', label: 'Karnataka' },
              { id: 'central', label: 'Central' },
              { id: 'saved', label: `Saved (${savedSchemeIds.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                scope === tab.id
                  ? 'bg-dm-primary text-white'
                  : 'text-dm-muted hover:text-dm-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-dm-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search schemes..."
            className="w-full min-h-[40px] pl-9 pr-3 border border-dm-border rounded-xl text-sm"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-dm-surface border border-dm-border rounded-2xl p-8 text-center text-sm text-dm-muted">
            No schemes match your selection.
          </div>
        ) : (
          filtered.map((s) => {
            const saved = savedSchemeIds.includes(s.id);
            const localizedName =
              language === 'kn' && s.nameKn
                ? s.nameKn
                : language === 'hi' && s.nameHi
                  ? s.nameHi
                  : s.name;
            return (
              <article
                key={s.id}
                className="bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-dm-accent-soft capitalize">
                      {s.scope} Government · Verified {formatDate(s.lastVerifiedDate)}
                    </p>
                    <h2 className="text-xl font-bold text-dm-ink mt-1">{localizedName}</h2>
                    {localizedName !== s.name && (
                      <p className="text-xs text-dm-muted mt-0.5">{s.name}</p>
                    )}
                    <p className="text-sm text-dm-muted mt-2 max-w-3xl leading-relaxed">
                      {s.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSave(s.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      saved
                        ? 'bg-dm-light border-dm-accent-soft text-dm-accent'
                        : 'bg-dm-surface border-dm-border text-dm-muted hover:bg-dm-bg'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    {saved ? 'Saved' : 'Save Scheme'}
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4 pt-3 border-t border-dm-border text-sm">
                  <div>
                    <h3 className="font-semibold text-dm-ink">Benefits</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">{s.benefits}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-dm-ink">Eligibility</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">{s.eligibility}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-dm-ink">Required Documents</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">{s.requiredDocuments}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-dm-ink">How to Apply</h3>
                    <p className="text-dm-muted mt-1 leading-relaxed">
                      {s.applicationProcedure}
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#16A34A] font-medium">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Official government portal
                  </span>
                  <a
                    href={s.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 bg-dm-primary hover:bg-dm-dark text-white text-xs font-semibold rounded-xl transition-colors"
                  >
                    Open Official Portal
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
