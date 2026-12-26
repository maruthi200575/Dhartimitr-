import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Sprout,
  Store,
} from 'lucide-react';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher.tsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { AUTH_COPY } from '../../utils/authCopy.ts';

const FARM_IMG = '/src/assets/images/hero_dartimitr_farm_1798057151220.jpg';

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

interface SignupPageProps {
  initialRole?: 'farmer' | 'provider';
  onBackHome: () => void;
  onGoLogin: () => void;
}

export function SignupPage({
  initialRole = 'farmer',
  onBackHome,
  onGoLogin,
}: SignupPageProps) {
  const { language } = useLanguage();
  const { login, registerWithPassword, error: authError, clearError } = useAuth();
  const copy = AUTH_COPY[language] ?? AUTH_COPY.en;

  const [role, setRole] = useState<'farmer' | 'provider'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [district, setDistrict] = useState('Bengaluru Rural');
  const [location, setLocation] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayedError = localError || authError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (fullName.trim().length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }
    if (role === 'provider' && businessName.trim().length < 2) {
      setLocalError('Please enter your business or shop name.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithPassword({
        role,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        district,
        location: location.trim() || district,
        preferredLanguage: language,
        businessName: role === 'provider' ? businessName.trim() : undefined,
        address: role === 'provider' ? address.trim() || location.trim() || district : undefined,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
    setLocalError(null);
    clearError();
    setGoogleBusy(true);
    try {
      await login(role);
    } catch {
      // handled in AuthContext
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div className="relative isolate min-h-screen flex flex-col justify-between p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      {/* Full-Viewport Field Background */}
      <img
        src={FARM_IMG}
        alt="Sunlit Indian agricultural fields"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover z-0"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-gradient-to-b from-[#0E2616]/40 via-[#102919]/30 to-[#0B1F13]/55 dark:from-[#0C0F0B]/72 dark:via-[#111510]/64 dark:to-[#0A0D09]/82"
      />

      {/* Top Navigation Row */}
      <div className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onGoLogin}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-dm-surface/90 hover:bg-dm-surface border border-white/50 dark:border-[#323C2F] text-xs sm:text-sm font-semibold text-dm-accent backdrop-blur-sm transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{copy.backLogin}</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="hidden sm:inline-flex items-center min-h-[36px] px-3 py-1.5 rounded-lg bg-dm-surface/80 hover:bg-dm-surface border border-white/40 dark:border-[#323C2F] text-xs font-semibold text-dm-ink-soft hover:text-dm-accent backdrop-blur-sm transition-colors cursor-pointer"
          >
            {copy.backHome}
          </button>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </div>

      {/* Centered Signup Card */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-6 gap-3.5">
        <div className="w-full max-w-[560px] mx-auto bg-dm-surface/95 dark:bg-[#171B15]/92 backdrop-blur-md border border-white/60 dark:border-[#323C2F] rounded-3xl shadow-2xl p-6 sm:p-8 space-y-5 dm-card-edge">
          <div className="text-center space-y-1.5">
            <img
              src="/assets/aistudio/image_51381270.png"
              alt="DhartiMitr logo"
              width={48}
              height={48}
              className="w-12 h-12 rounded-full bg-white object-contain mx-auto shadow-sm"
            />
            <p className="font-editorial text-2xl font-bold text-dm-accent">DhartiMitr</p>
            <p className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-card">
              {copy.signupTitle}
            </p>
            <p className="text-sm text-dm-muted">{copy.signupSub}</p>
            <p className="text-[11px] text-dm-muted-faint">{copy.signupRoleHint}</p>
          </div>

          {/* Strictly Farmer or Service Provider only */}
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { id: 'farmer', label: copy.roleFarmer, icon: <Sprout className="w-6 h-6" /> },
                { id: 'provider', label: copy.roleProvider, icon: <Store className="w-6 h-6" /> },
              ] as const
            ).map((card) => {
              const active = role === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setRole(card.id);
                    setLocalError(null);
                  }}
                  className={`relative p-3.5 rounded-xl border flex items-center justify-center gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-dm-light border-dm-accent text-dm-accent'
                      : 'bg-dm-surface border-dm-border text-dm-muted-mid hover:bg-dm-bg'
                  }`}
                >
                  {active && (
                    <CheckCircle2 className="w-4 h-4 text-dm-accent absolute top-2 right-2" />
                  )}
                  {card.icon}
                  <span className="text-sm font-semibold">{card.label}</span>
                </button>
              );
            })}
          </div>

          {displayedError && (
            <div className="p-3 rounded-xl bg-dm-danger-bg border border-dm-danger-border text-xs text-dm-danger-text">
              {displayedError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                  {copy.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                  {copy.phone} *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
            </div>

            {role === 'provider' && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                    {copy.businessName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g., Kaveri Krishi Kendra"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                    {copy.address}
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                  />
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                  {copy.email} *
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                  {copy.password} * <span className="font-normal text-dm-muted-faint">({copy.passwordHint})</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] pl-3.5 pr-10 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dm-muted-dim cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                  {copy.district} *
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-dm-ink-body mb-1">
                  {copy.village}
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || googleBusy}
              className="w-full min-h-[48px] bg-dm-dark hover:bg-dm-dark-hover disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? copy.creatingAccount : copy.createAccountBtn}</span>
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-dm-muted-faint">
            <div className="flex-1 h-px bg-dm-border" />
            <span>{copy.orDivider}</span>
            <div className="flex-1 h-px bg-dm-border" />
          </div>

          <button
            type="button"
            disabled={googleBusy || submitting}
            onClick={handleGoogleSignup}
            className="w-full min-h-[46px] px-4 bg-dm-surface hover:bg-dm-bg border border-dm-border text-dm-ink-card text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            {googleBusy ? (
              <Loader2 className="w-4 h-4 animate-spin text-dm-accent" />
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            )}
            <span>{copy.googleSignupBtn} ({role === 'provider' ? copy.roleProvider : copy.roleFarmer})</span>
          </button>

          <p className="text-center text-xs text-dm-muted">
            {copy.alreadyAccount}{' '}
            <button
              type="button"
              onClick={onGoLogin}
              className="font-semibold text-dm-accent hover:underline cursor-pointer"
            >
              {copy.loginHereLink}
            </button>
          </p>
        </div>

        <div className="max-w-[560px] w-full mx-auto rounded-2xl bg-dm-bg-footer/92 dark:bg-[#171B15]/90 backdrop-blur-md border border-white/50 dark:border-[#323C2F] px-4 py-2.5 flex items-center gap-2.5 text-[11px] text-dm-muted shadow-lg">
          <ShieldCheck className="w-4 h-4 text-dm-accent shrink-0" aria-hidden="true" />
          <span>{copy.securityDesc}</span>
        </div>
      </div>
    </div>
  );
}
