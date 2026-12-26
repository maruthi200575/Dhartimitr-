import React, { useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import type { CropScan, Farm, ProfitCalculation, ServiceEnquiry } from '../../types/dartimitr.ts';
import { formatDate } from '../../utils/format.ts';

interface FarmerProfilePageProps {
  farms: Farm[];
  scans: CropScan[];
  calculations: ProfitCalculation[];
  enquiries: ServiceEnquiry[];
}

export function FarmerProfilePage({
  farms,
  scans,
  calculations,
  enquiries,
}: FarmerProfilePageProps) {
  const { appUser, logout, refreshProfile } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(appUser?.fullName || '');
  const [phone, setPhone] = useState(appUser?.phone || '');
  const [district, setDistrict] = useState(appUser?.district || 'Bengaluru Rural');
  const [location, setLocation] = useState(appUser?.location || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          district: district.trim(),
          location: location.trim(),
          preferredLanguage: language,
        }),
      });
      if (!res.ok) throw new Error();
      await refreshProfile();
      showToast('Profile updated.', 'success');
    } catch {
      showToast('Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {appUser?.avatarUrl ? (
            <img
              src={appUser.avatarUrl}
              alt={appUser.fullName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-dm-border"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-dm-light text-dm-accent font-bold text-2xl flex items-center justify-center border border-dm-border">
              {(appUser?.fullName || 'F').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-dm-ink">{appUser?.fullName}</h1>
            <p className="text-sm text-dm-muted">
              Farmer Account · {appUser?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="min-h-[42px] px-4 py-2 border border-dm-danger-border bg-dm-danger-bg text-dm-danger-text rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          {t('signOut')}
        </button>
      </div>

      {/* Activity Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
          <p className="text-xs text-dm-muted">Registered Farms</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-dm-ink mt-1">
            {farms.length}
          </p>
        </div>
        <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
          <p className="text-xs text-dm-muted">Crop Scans</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-dm-ink mt-1">
            {scans.length}
          </p>
        </div>
        <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
          <p className="text-xs text-dm-muted">Saved Calculations</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-dm-ink mt-1">
            {calculations.length}
          </p>
        </div>
        <div className="bg-dm-surface border border-dm-border rounded-2xl p-4">
          <p className="text-xs text-dm-muted">Service Enquiries</p>
          <p className="text-2xl font-mono font-bold tabular-nums text-dm-ink mt-1">
            {enquiries.length}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-dm-surface border border-dm-border rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dm-border">
          <h2 className="font-bold text-base text-dm-ink">Account Details & Preferences</h2>
          <LanguageSwitcher />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 border border-dm-border rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] px-3.5 border border-dm-border rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">District</label>
            <input
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full min-h-[44px] px-3.5 border border-dm-border rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Village / Area</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full min-h-[44px] px-3.5 border border-dm-border rounded-xl text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 bg-dm-primary hover:bg-dm-dark text-white font-semibold text-sm rounded-xl inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Farmer Service Enquiries */}
      <div className="bg-dm-surface border border-dm-border rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-dm-border">
          <h2 className="font-bold text-base text-dm-ink">My Service Enquiries</h2>
        </div>
        {enquiries.length === 0 ? (
          <p className="p-6 text-sm text-dm-muted text-center">
            Enquiries you send to nearby service providers will appear here.
          </p>
        ) : (
          <div className="divide-y divide-dm-border">
            {enquiries.map((e) => (
              <div key={e.id} className="p-4 text-sm space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-dm-ink">{e.serviceName}</p>
                  <span className="text-xs font-semibold capitalize text-dm-accent-soft">
                    {e.status} · {formatDate(e.createdAt)}
                  </span>
                </div>
                <p className="text-dm-muted">{e.message}</p>
                {e.providerResponse && (
                  <p className="text-xs text-dm-accent bg-dm-light p-2.5 rounded-lg mt-2">
                    <strong>Provider reply:</strong> {e.providerResponse}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
