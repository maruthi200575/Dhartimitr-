import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sprout,
  Store,
  User,
} from 'lucide-react';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher.tsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { AUTH_COPY } from '../../utils/authCopy.ts';
import type { AppRole } from '../../types/dartimitr.ts';

const FARM_IMG = '/src/assets/images/hero_dartimitr_farm_1798057151220.jpg';

interface LoginPageProps {
  onBackHome: () => void;
  onGoSignup: (defaultRole?: 'farmer' | 'provider') => void;
}

export function LoginPage({ onBackHome, onGoSignup }: LoginPageProps) {
  const { language } = useLanguage();
  const { login, loginWithPassword, error: authError, clearError } = useAuth();
  const copy = AUTH_COPY[language] ?? AUTH_COPY.en;

  const [selectedRole, setSelectedRole] = useState<AppRole>('farmer');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Forgot password inline mode
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [forgotBusy, setForgotBusy] = useState(false);

  const displayedError = localError || authError;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();
    if (!identifier.trim() || !password) {
      setLocalError('Please enter your email/phone number and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithPassword({
        identifier: identifier.trim(),
        password,
        expectedRole: selectedRole,
        rememberMe,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    clearError();
    setGoogleBusy(true);
    try {
      await login(selectedRole);
    } catch {
      // AuthContext already displays the message
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setForgotMsg(null);
    setForgotBusy(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Please enter a valid email.');
      setForgotMsg(data.message || 'Check recovery instructions above.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to check recovery options.');
    } finally {
      setForgotBusy(false);
    }
  };

  const roleCards: Array<{ id: AppRole; label: string; icon: React.ReactNode }> = [
    { id: 'admin', label: copy.roleAdmin, icon: <ShieldCheck className="w-6 h-6" /> },
    { id: 'farmer', label: copy.roleFarmer, icon: <Sprout className="w-6 h-6" /> },
    { id: 'provider', label: copy.roleProvider, icon: <Store className="w-6 h-6" /> },
  ];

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
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-dm-surface/90 hover:bg-dm-surface border border-white/50 dark:border-[#323C2F] text-xs sm:text-sm font-semibold text-dm-ink-soft hover:text-dm-accent backdrop-blur-sm transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.backHome}</span>
        </button>
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </div>

      {/* Centered Login Card */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-6 sm:py-8 gap-3.5">
        <div className="w-full max-w-[460px] mx-auto bg-dm-surface/95 dark:bg-[#171B15]/92 backdrop-blur-md border border-white/60 dark:border-[#323C2F] rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 dm-card-edge">
          <div className="text-center space-y-1.5">
            <img
              src="/assets/aistudio/image_51381270.png"
              alt="DhartiMitr logo"
              width={56}
              height={56}
              className="w-14 h-14 rounded-full bg-white object-contain mx-auto shadow-sm"
            />
            <p className="font-editorial text-3xl font-bold text-dm-accent">DhartiMitr</p>
            <p className="text-xs text-dm-muted-dim font-medium tracking-wide">
              {copy.brandSubtitle}
            </p>
          </div>

          {forgotMode ? (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div className="text-center space-y-1">
                <h2 className="font-editorial text-2xl font-bold text-dm-ink-card">
                  {copy.forgotTitle}
                </h2>
                <p className="text-sm text-dm-muted">{copy.forgotDesc}</p>
              </div>

              {displayedError && (
                <div className="p-3 rounded-xl bg-dm-danger-bg border border-dm-danger-border text-xs text-dm-danger-text">
                  {displayedError}
                </div>
              )}
              {forgotMsg && (
                <div className="p-3.5 rounded-xl bg-dm-light border border-dm-border-soft text-xs text-dm-accent leading-relaxed">
                  {forgotMsg}
                </div>
              )}

              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder={copy.email}
                className="w-full min-h-[46px] px-4 rounded-xl border border-dm-border bg-dm-surface text-sm focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
              />

              <button
                type="submit"
                disabled={forgotBusy}
                className="w-full min-h-[46px] bg-dm-dark hover:bg-dm-dark-hover disabled:opacity-60 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                {forgotBusy ? '...' : copy.forgotSubmit}
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setForgotMsg(null);
                  setLocalError(null);
                }}
                className="w-full text-xs font-semibold text-dm-accent hover:underline cursor-pointer"
              >
                {copy.backLogin}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="text-center space-y-1">
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-dm-ink-card">
                  {copy.welcomeTitle}
                </h2>
                <p className="text-sm text-dm-muted">{copy.welcomeSub}</p>
              </div>

              {/* 3 Role Selector Cards */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-dm-ink-card">{copy.selectRole}</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {roleCards.map((card) => {
                    const active = selectedRole === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => {
                          setSelectedRole(card.id);
                          setLocalError(null);
                          clearError();
                        }}
                        className={`relative p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-dm-light border-dm-accent text-dm-accent shadow-xs'
                            : 'bg-dm-surface border-dm-border text-dm-muted-mid hover:bg-dm-bg'
                        }`}
                      >
                        {active && (
                          <CheckCircle2
                            className="w-4 h-4 text-dm-accent absolute top-1.5 right-1.5"
                            aria-hidden="true"
                          />
                        )}
                        {card.icon}
                        <span className="text-xs font-semibold leading-tight text-center">
                          {card.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {displayedError && (
                <div className="p-3 rounded-xl bg-dm-danger-bg border border-dm-danger-border text-xs text-dm-danger-text leading-relaxed">
                  {displayedError}
                </div>
              )}

              <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                <div className="relative">
                  <User
                    className="w-4 h-4 text-dm-muted-dim absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={copy.emailOrPhone}
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-dm-border bg-dm-surface text-sm text-dm-ink-card focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                  />
                </div>

                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-dm-muted-dim absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={copy.password}
                    className="w-full min-h-[46px] pl-10 pr-11 rounded-xl border border-dm-border bg-dm-surface text-sm text-dm-ink-card focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dm-muted-dim hover:text-dm-accent cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-2 text-dm-muted-mid cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-dm-border-mid text-dm-accent focus:ring-dm-accent-soft"
                    />
                    <span>{copy.rememberMe}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setLocalError(null);
                    }}
                    className="font-semibold text-dm-accent hover:underline cursor-pointer"
                  >
                    {copy.forgotPassword}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting || googleBusy}
                  className="w-full min-h-[48px] bg-dm-dark hover:bg-dm-dark-hover disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? copy.loggingIn : copy.loginBtn}</span>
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
                onClick={handleGoogleLogin}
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
                <span>{copy.googleBtn}</span>
              </button>

              {selectedRole !== 'admin' && (
                <p className="text-center text-xs text-dm-muted">
                  {copy.noAccount}{' '}
                  <button
                    type="button"
                    onClick={() => onGoSignup(selectedRole === 'provider' ? 'provider' : 'farmer')}
                    className="font-semibold text-dm-accent hover:underline cursor-pointer"
                  >
                    {copy.createAccountLink}
                  </button>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Security Assurance Strip */}
        <div className="max-w-[460px] w-full mx-auto rounded-2xl bg-dm-bg-footer/92 dark:bg-[#171B15]/90 backdrop-blur-md border border-white/50 dark:border-[#323C2F] px-4 py-3 flex items-center gap-3 shadow-lg">
          <div className="w-8 h-8 rounded-lg bg-dm-dark text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-dm-ink-card">{copy.securityTitle}</p>
            <p className="text-[11px] text-dm-muted">{copy.securityDesc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
