import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { LanguageProvider } from './contexts/LanguageContext.tsx';
import { ThemeProvider } from './contexts/ThemeContext.tsx';
import { ToastProvider } from './components/common/Toast.tsx';
import { BrandMark } from './components/common/BrandMark.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { OfflineIndicator } from './components/common/OfflineIndicator.tsx';
import { AuthScreen } from './pages/auth/AuthScreen.tsx';
import { LoginPage } from './pages/auth/LoginPage.tsx';
import { SignupPage } from './pages/auth/SignupPage.tsx';
import { OnboardingScreen } from './pages/auth/OnboardingScreen.tsx';
import { FarmerApp } from './pages/farmer/FarmerApp.tsx';
import { ProviderApp } from './pages/provider/ProviderApp.tsx';
import { AdminApp } from './pages/admin/AdminApp.tsx';
import { ShieldAlert, LogOut } from 'lucide-react';

type PublicView = 'public' | 'login' | 'signup';

function DartiMitrRouter() {
  const { appUser, loading, suspended, logout } = useAuth();
  const [publicView, setPublicView] = useState<PublicView>('public');
  const [signupRole, setSignupRole] = useState<'farmer' | 'provider'>('farmer');

  if (loading) {
    return (
      <div className="min-h-screen bg-dm-bg flex flex-col items-center justify-center gap-4 p-6">
        <BrandMark />
        <p className="text-sm text-dm-muted">Preparing your workspace...</p>
      </div>
    );
  }

  if (!appUser) {
    if (publicView === 'login') {
      return (
        <LoginPage
          onBackHome={() => setPublicView('public')}
          onGoSignup={(role = 'farmer') => {
            setSignupRole(role);
            setPublicView('signup');
          }}
        />
      );
    }
    if (publicView === 'signup') {
      return (
        <SignupPage
          initialRole={signupRole}
          onBackHome={() => setPublicView('public')}
          onGoLogin={() => setPublicView('login')}
        />
      );
    }
    return (
      <AuthScreen
        onGoLogin={() => setPublicView('login')}
        onGoSignup={(role = 'farmer') => {
          setSignupRole(role);
          setPublicView('signup');
        }}
      />
    );
  }

  if (suspended || appUser.status !== 'active') {
    return (
      <div className="min-h-screen bg-dm-bg flex items-center justify-center p-4">
        <div className="bg-dm-surface border border-dm-danger-border rounded-3xl p-8 max-w-md text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#DC2626] mx-auto" aria-hidden="true" />
          <h1 className="text-xl font-bold text-dm-ink">Account Suspended</h1>
          <p className="text-sm text-dm-muted">
            Your DhartiMitr account ({appUser.email}) is currently suspended. Contact platform administration for assistance.
          </p>
          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] px-5 bg-[#202820] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // First-time Google users choose Farmer or Service Provider (Admins skip onboarding)
  if (!appUser.onboardingCompleted && appUser.role !== 'admin') {
    return <OnboardingScreen />;
  }

  // Automatic strict 3-role dashboard routing
  if (appUser.role === 'admin') {
    return <AdminApp />;
  }
  if (appUser.role === 'provider') {
    return <ProviderApp />;
  }
  return <FarmerApp />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <DartiMitrRouter />
              <OfflineIndicator />
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
