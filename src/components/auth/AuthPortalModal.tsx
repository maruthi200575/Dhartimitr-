import { useState } from 'react';
import { Sprout, Store, ShieldCheck, ArrowRight, KeyRound, Mail, Phone, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';

export type AuthModalTab = 'login' | 'register' | 'forgot';

interface AuthPortalModalProps {
  open: boolean;
  initialTab: AuthModalTab;
  allowRegistration?: boolean;
  onClose: () => void;
}

export function AuthPortalModal({
  open,
  initialTab,
  allowRegistration = true,
  onClose,
}: AuthPortalModalProps) {
  const { login, error } = useAuth();
  const { t } = useLanguage();
  const [tab, setTab] = useState<AuthModalTab>(
    initialTab === 'register' && !allowRegistration ? 'login' : initialTab,
  );
  const [busyRole, setBusyRole] = useState<'farmer' | 'provider' | 'admin' | null>(null);

  if (!open) return null;

  const activeTab: AuthModalTab =
    tab === 'register' && !allowRegistration ? 'login' : tab;

  const handleGoogle = async (role: 'farmer' | 'provider' | 'admin') => {
    setBusyRole(role);
    try {
      await login(role);
      onClose();
    } catch {
      // Error displayed via AuthContext
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-portal-title"
      onClick={onClose}
    >
      <div
        className="bg-dm-surface border border-dm-border rounded-3xl p-6 sm:p-7 w-full max-w-md shadow-2xl max-h-[92vh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('cropClose')}
          className="absolute top-4 right-4 p-2 rounded-xl text-dm-muted hover:bg-dm-bg-subtle hover:text-dm-accent cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tabs */}
        <div
          className={`grid ${allowRegistration ? 'grid-cols-3' : 'grid-cols-2'} gap-1 p-1 bg-dm-bg border border-dm-border rounded-xl mb-5 mr-8`}
        >
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`py-2 px-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'login'
                ? 'bg-dm-surface text-dm-accent shadow-xs border border-dm-border'
                : 'text-dm-muted hover:text-dm-ink'
            }`}
          >
            {t('authTabLogin')}
          </button>
          {allowRegistration && (
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`py-2 px-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-dm-surface text-dm-accent shadow-xs border border-dm-border'
                  : 'text-dm-muted hover:text-dm-ink'
              }`}
            >
              {t('authTabRegister')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('forgot')}
            className={`py-2 px-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'forgot'
                ? 'bg-dm-surface text-dm-accent shadow-xs border border-dm-border'
                : 'text-dm-muted hover:text-dm-ink'
            }`}
          >
            {t('authTabRecovery')}
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-dm-danger-bg border border-dm-danger-border text-dm-danger-text text-xs sm:text-sm">
            {error}
          </div>
        )}

        {activeTab === 'login' && (
          <div>
            <h2 id="auth-portal-title" className="text-xl sm:text-2xl font-bold text-dm-ink-card">
              {t('authModalTitleLogin')}
            </h2>
            <p className="text-xs sm:text-sm text-dm-muted mt-1 leading-relaxed">
              {t('authModalLoginDesc')}
            </p>

            <div className="mt-4 space-y-3">
              {/* Farmer */}
              <div className="p-3.5 rounded-2xl border border-dm-border bg-dm-bg space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-dm-light text-dm-accent-soft flex items-center justify-center shrink-0">
                    <Sprout className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-dm-ink">{t('farmerRole')}</p>
                    <p className="text-xs text-dm-muted mt-0.5">{t('authFarmerCardDesc')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => handleGoogle('farmer')}
                  className="w-full min-h-[42px] px-4 bg-dm-primary hover:bg-dm-dark disabled:opacity-60 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{busyRole === 'farmer' ? t('authConnecting') : t('authFarmerSignInBtn')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              {/* Service Provider */}
              <div className="p-3.5 rounded-2xl border border-dm-border bg-dm-surface space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-dm-light text-dm-accent flex items-center justify-center shrink-0">
                    <Store className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-dm-ink">{t('providerRole')}</p>
                    <p className="text-xs text-dm-muted mt-0.5">{t('authProviderCardDesc')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => handleGoogle('provider')}
                  className="w-full min-h-[42px] px-4 bg-dm-dark hover:bg-dm-dark-hover disabled:opacity-60 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{busyRole === 'provider' ? t('authConnecting') : t('authProviderSignInBtn')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              {/* Admin */}
              <div className="p-3.5 rounded-2xl border border-dm-border bg-dm-surface space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F1F5F2] text-dm-ink flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-dm-ink">{t('adminRole')}</p>
                    <p className="text-xs text-dm-muted mt-0.5">{t('authAdminCardDesc')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => handleGoogle('admin')}
                  className="w-full min-h-[42px] px-4 bg-[#202820] hover:bg-[#323E32] disabled:opacity-60 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{busyRole === 'admin' ? t('authVerifying') : t('authAdminSignInBtn')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'register' && allowRegistration && (
          <div>
            <h2 id="auth-portal-title" className="text-xl sm:text-2xl font-bold text-dm-ink-card">
              {t('authModalTitleRegister')}
            </h2>
            <p className="text-xs sm:text-sm text-dm-muted mt-1 leading-relaxed">
              {t('authModalRegisterDesc')}
            </p>

            <div className="mt-4 space-y-3">
              <div className="p-4 rounded-2xl bg-dm-light border border-dm-border space-y-3">
                <div className="flex items-start gap-3">
                  <Sprout className="w-5 h-5 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-sm text-dm-ink">{t('farmerRole')}</p>
                    <p className="text-xs text-dm-muted mt-0.5">{t('authFarmerCardDesc')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => handleGoogle('farmer')}
                  className="w-full min-h-[42px] px-4 bg-dm-primary hover:bg-dm-dark disabled:opacity-60 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{busyRole === 'farmer' ? t('authConnecting') : t('authFarmerRegBtn')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-dm-surface border border-dm-border space-y-3">
                <div className="flex items-start gap-3">
                  <Store className="w-5 h-5 text-dm-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-sm text-dm-ink">{t('providerRole')}</p>
                    <p className="text-xs text-dm-muted mt-0.5">{t('authProviderCardDesc')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => handleGoogle('provider')}
                  className="w-full min-h-[42px] px-4 bg-dm-dark hover:bg-dm-dark-hover disabled:opacity-60 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{busyRole === 'provider' ? t('authConnecting') : t('authProviderRegBtn')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p className="mt-4 text-xs text-dm-muted leading-relaxed">{t('roleHint')}</p>
          </div>
        )}

        {activeTab === 'forgot' && (
          <div>
            <h2
              id="auth-portal-title"
              className="text-xl font-bold text-dm-ink-card flex items-center gap-2"
            >
              <KeyRound className="w-5 h-5 text-dm-accent-soft" aria-hidden="true" />
              <span>{t('authModalTitleRecovery')}</span>
            </h2>
            <p className="text-sm text-dm-muted mt-2 leading-relaxed">{t('authRecoveryDesc')}</p>
            <div className="mt-4 space-y-3 text-xs sm:text-sm text-dm-muted">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-dm-bg border border-dm-border">
                <Mail className="w-4 h-4 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                <p>{t('authRecoveryGoogle')}</p>
              </div>
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-dm-bg border border-dm-border">
                <Phone className="w-4 h-4 text-dm-accent-soft shrink-0 mt-0.5" aria-hidden="true" />
                <p>{t('roleHint')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab('login')}
              className="mt-5 w-full min-h-[42px] px-4 bg-dm-surface border border-dm-border hover:bg-dm-light text-dm-accent font-semibold text-sm rounded-xl cursor-pointer"
            >
              {t('authBackToLogin')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
