import React, { useState } from 'react';
import { Sprout, Store, Check } from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark.tsx';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher.tsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';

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

export function OnboardingScreen() {
  const { appUser, intendedRole, completeOnboarding, logout } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [role, setRole] = useState<'farmer' | 'provider'>(
    intendedRole === 'provider' ? 'provider' : 'farmer',
  );
  const [fullName, setFullName] = useState(appUser?.fullName || '');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState(appUser?.district || 'Bengaluru Rural');
  const [location, setLocation] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast('Please enter your full name.', 'error');
      return;
    }
    if (role === 'provider' && businessName.trim().length < 2) {
      showToast('Please enter your business name.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await completeOnboarding({
        role,
        fullName: fullName.trim(),
        phone: phone.trim(),
        district,
        location: location.trim() || district,
        preferredLanguage: language,
        businessName: role === 'provider' ? businessName.trim() : undefined,
      });
      showToast('Welcome to DhartiMitr! Your account is ready.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-dm-bg flex flex-col">
      <header className="bg-dm-surface border-b border-dm-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandMark />
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <LanguageSwitcher />
            <button
              type="button"
              onClick={logout}
              className="text-sm font-medium text-dm-muted hover:text-dm-ink whitespace-nowrap cursor-pointer"
            >
              {t('signOut')}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="bg-dm-surface border border-dm-border rounded-3xl p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-dm-ink">
            {t('onboardingTitle')}
          </h1>
          <p className="text-sm text-dm-muted mt-1.5">
            {t('roleHint')}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('farmer')}
                className={`relative p-5 text-left rounded-2xl border transition-colors cursor-pointer ${
                  role === 'farmer'
                    ? 'bg-dm-light border-dm-accent-soft'
                    : 'bg-dm-surface border-dm-border hover:bg-dm-bg'
                }`}
              >
                {role === 'farmer' && (
                  <Check className="absolute top-4 right-4 w-5 h-5 text-dm-accent-soft" aria-hidden="true" />
                )}
                <Sprout className="w-7 h-7 text-dm-accent-soft mb-3" aria-hidden="true" />
                <p className="font-semibold text-dm-ink">{t('farmerRole')}</p>
                <p className="text-xs text-dm-muted mt-1">
                  Manage farms, scan crops, check mandi prices, schemes & weather.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('provider')}
                className={`relative p-5 text-left rounded-2xl border transition-colors cursor-pointer ${
                  role === 'provider'
                    ? 'bg-dm-light border-dm-accent-soft'
                    : 'bg-dm-surface border-dm-border hover:bg-dm-bg'
                }`}
              >
                {role === 'provider' && (
                  <Check className="absolute top-4 right-4 w-5 h-5 text-dm-accent-soft" aria-hidden="true" />
                )}
                <Store className="w-7 h-7 text-dm-accent-soft mb-3" aria-hidden="true" />
                <p className="font-semibold text-dm-ink">{t('providerRole')}</p>
                <p className="text-xs text-dm-muted mt-1">
                  Publish seed, fertilizer, machinery, soil lab, or storage services.
                </p>
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-dm-ink mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-dm-ink mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
            </div>

            {role === 'provider' && (
              <div>
                <label className="block text-sm font-medium text-dm-ink mb-1.5">
                  Business / Shop Name *
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g., Kaveri Seeds & Fertilizers"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-dm-ink mb-1.5">
                  District *
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-dm-ink mb-1.5">
                  Village / Town
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter village or area"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-5 py-3 bg-dm-primary hover:bg-dm-dark disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
            >
              {submitting ? 'Setting up account...' : 'Complete Registration'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
