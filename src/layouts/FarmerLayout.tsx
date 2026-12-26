import React, { useState } from 'react';
import {
  Home,
  TrendingUp,
  ScanLine,
  MessageSquare,
  User,
  Bell,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/common/BrandMark.tsx';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher.tsx';
import { ThemeToggle } from '../components/common/ThemeToggle.tsx';
import { PWAInstallButton } from '../components/common/PWAInstallButton.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';
import type { NotificationItem } from '../types/dartimitr.ts';
import { formatDate } from '../utils/format.ts';

export type FarmerTab =
  | 'home'
  | 'market'
  | 'scan'
  | 'assistant'
  | 'profile'
  | 'schemes'
  | 'calculator'
  | 'services'
  | 'weather'
  | 'crops';

interface FarmerLayoutProps {
  activeTab: FarmerTab;
  onTabChange: (tab: FarmerTab) => void;
  notifications: NotificationItem[];
  children: React.ReactNode;
}

export function FarmerLayout({
  activeTab,
  onTabChange,
  notifications,
  children,
}: FarmerLayoutProps) {
  const { appUser } = useAuth();
  const { t } = useLanguage();
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems: Array<{ id: FarmerTab; label: string; icon: React.ReactNode; primary?: boolean }> = [
    { id: 'home', label: t('home'), icon: <Home className="w-5 h-5" /> },
    { id: 'market', label: t('market'), icon: <TrendingUp className="w-5 h-5" /> },
    { id: 'scan', label: t('cropScan'), icon: <ScanLine className="w-6 h-6" />, primary: true },
    { id: 'assistant', label: t('assistant'), icon: <MessageSquare className="w-5 h-5" /> },
    { id: 'profile', label: t('profile'), icon: <User className="w-5 h-5" /> },
  ];

  const desktopActive = (id: FarmerTab) =>
    activeTab === id ||
    (id === 'home' &&
      ['schemes', 'calculator', 'services', 'weather', 'crops'].includes(activeTab));

  return (
    <div className="min-h-screen bg-dm-bg flex flex-col">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 bg-dm-surface/95 backdrop-blur-md border-b border-dm-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => onTabChange('home')}
              className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-dm-accent-soft rounded-lg"
            >
              <BrandMark compact />
            </button>

            <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    desktopActive(item.id)
                      ? 'border-dm-accent-soft text-dm-accent font-semibold'
                      : 'border-transparent text-dm-muted hover:text-dm-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton compact />
            <ThemeToggle />
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-dm-muted hover:bg-dm-light hover:text-dm-accent cursor-pointer"
              aria-label="Open notifications"
            >
              <Bell className="w-5 h-5" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D97706]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('profile')}
              className="flex items-center gap-2 rounded-xl pr-2 hover:bg-dm-light transition-colors cursor-pointer"
            >
              {appUser?.avatarUrl ? (
                <img
                  src={appUser.avatarUrl}
                  alt={appUser.fullName || 'Farmer avatar'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-dm-border"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-dm-light text-dm-accent font-semibold text-xs flex items-center justify-center border border-dm-border">
                  {(appUser?.fullName || 'F').slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="hidden md:inline text-sm font-medium text-dm-ink max-w-[120px] truncate">
                {appUser?.fullName?.split(' ')[0] || 'Farmer'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10">
        <div className="sm:hidden mb-4 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-dm-muted truncate">
            {t('greeting')}, {appUser?.fullName?.split(' ')[0] || 'Farmer'}
          </span>
          <LanguageSwitcher />
        </div>
        {children}
      </main>

      {/* Mobile 5-Item Bottom Navigation with Prominent Central Crop Scan */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-dm-surface/95 backdrop-blur-md border-t border-dm-border pb-safe"
        aria-label="Farmer navigation"
      >
        <div className="grid grid-cols-5 items-end h-16 px-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            if (item.primary) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className="flex flex-col items-center justify-center -mt-5 pb-1.5 cursor-pointer"
                >
                  <span
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md transition-transform active:scale-95 ${
                      active
                        ? 'bg-dm-dark text-white'
                        : 'bg-dm-primary text-white'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`text-[10px] font-semibold mt-1 whitespace-nowrap ${
                      active ? 'text-dm-accent' : 'text-dm-muted'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center pb-1.5 transition-colors cursor-pointer ${
                  active ? 'text-dm-accent-soft' : 'text-dm-muted'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-medium mt-1 whitespace-nowrap truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end">
          <div className="bg-dm-surface w-full max-w-sm h-full flex flex-col border-l border-dm-border shadow-xl">
            <div className="px-5 h-16 border-b border-dm-border flex items-center justify-between">
              <h2 className="font-semibold text-dm-ink">Notifications</h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="p-2 rounded-lg text-dm-muted hover:bg-dm-bg cursor-pointer"
                aria-label="Close notifications"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-sm text-dm-muted text-center py-10">
                  No new advisories or notifications right now.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 rounded-xl bg-dm-bg border border-dm-border"
                  >
                    <p className="text-sm font-semibold text-dm-ink">{n.title}</p>
                    <p className="text-xs text-dm-muted mt-1 leading-relaxed">
                      {n.message}
                    </p>
                    <p className="text-[11px] text-dm-muted mt-2">
                      {n.type} · {formatDate(n.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
