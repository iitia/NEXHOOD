import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Database,
  Download,
  ImagePlus,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch, uploadImageFile } from '../lib/api';
import { SkeletonCard, useToast } from '../components/ToastContext';
import type { IntegrationConfig, PageId, User, UserRole } from '../types';

// ---------------- USER PROFILE ----------------
export function ProfilePage({
  user,
  onUserUpdate,
  onNavigate,
}: {
  user: User;
  onUserUpdate: (u: User) => void;
  onNavigate: (page: PageId) => void;
}) {
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(user.fullName);
  const [neighbourhood, setNeighbourhood] = useState(user.neighbourhood);
  const [flatNumber, setFlatNumber] = useState(user.flatNumber || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [bio, setBio] = useState(user.bio || '');
  const [verificationDocNote, setVerificationDocNote] = useState(user.verificationDocNote || '');
  const [savedData, setSavedData] = useState<{ products: Array<{ _id: string; title: string; price: number }>; posts: Array<{ _id: string; content: string }> }>({
    products: [],
    posts: [],
  });

  useEffect(() => {
    apiFetch<typeof savedData>('/api/saved')
      .then(setSavedData)
      .catch(() => {});
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      const res = await apiFetch<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ avatarUrl: url }),
      });
      onUserUpdate(res.user);
      showToast('Profile photo updated', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, neighbourhood, flatNumber, phone, bio }),
      });
      onUserUpdate(res.user);
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const submitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: User }>('/api/auth/request-verification', {
        method: 'POST',
        body: JSON.stringify({ verificationDocNote, flatNumber }),
      });
      onUserUpdate(res.user);
      showToast('Verification request submitted for admin review!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="rounded-2xl border border-[#EDE4DD] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={user.avatarUrl || '/src/assets/images/avatar_resident_default_1796055906238.jpg'}
            alt={user.fullName}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-xl object-cover border border-[#EDE4DD]"
          />
          <div>
            <h1 className="font-display font-bold text-2xl text-[#252525]">{user.fullName}</h1>
            <p className="text-xs text-[#858585]">
              {user.email} · {user.role} · Verification:{' '}
              <strong className={user.verificationStatus === 'verified' ? 'text-emerald-700' : 'text-[#F15A24]'}>
                {user.verificationStatus}
              </strong>
            </p>
            <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#F15A24] mt-1.5 cursor-pointer hover:underline">
              <ImagePlus className="w-3.5 h-3.5" />
              Change Photo
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="px-4 py-2 rounded-lg border border-[#EDE4DD] text-xs font-semibold hover:border-[#F15A24]"
        >
          Account Settings
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={saveProfile} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-[#F15A24]" />
            <h2 className="font-display font-bold text-lg text-[#252525]">Edit Profile Details</h2>
          </div>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <input
            type="text"
            required
            value={neighbourhood}
            onChange={(e) => setNeighbourhood(e.target.value)}
            placeholder="Neighbourhood"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={flatNumber}
              onChange={(e) => setFlatNumber(e.target.value)}
              placeholder="Flat / House No."
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Short neighbourhood bio..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
            Save Profile
          </button>
        </form>

        <div className="space-y-6">
          {/* Verification Request */}
          <form onSubmit={submitVerification} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#F15A24]" />
              <h2 className="font-display font-bold text-lg text-[#252525]">Resident Verification</h2>
            </div>
            <p className="text-xs text-[#858585]">
              Current status: <strong className="text-[#252525]">{user.verificationStatus}</strong>. Provide your flat number, society name, or utility reference for administrator verification.
            </p>
            <textarea
              rows={2}
              required
              value={verificationDocNote}
              onChange={(e) => setVerificationDocNote(e.target.value)}
              placeholder="e.g., Flat B-402, Gulmohar Greens · Electricity meter #88412"
              className="w-full px-3.5 py-2 rounded-lg border border-[#EDE4DD] text-xs"
            />
            <button
              type="submit"
              disabled={user.verificationStatus === 'verified'}
              className="px-4 py-2 rounded-lg bg-[#FFF0E8] hover:bg-[#F15A24] hover:text-white disabled:opacity-50 text-[#F15A24] text-xs font-semibold transition-colors"
            >
              {user.verificationStatus === 'verified' ? 'Profile Verified' : 'Submit Verification Request'}
            </button>
          </form>

          {/* Saved Items */}
          <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#252525]">Saved Items</h2>
            {savedData.products.length === 0 && savedData.posts.length === 0 ? (
              <p className="text-xs text-[#858585]">No saved marketplace listings or posts yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {savedData.products.map((p) => (
                  <div key={p._id} className="p-2.5 rounded-lg bg-[#FFFAF7] border border-[#EDE4DD] flex justify-between">
                    <span className="font-semibold text-[#252525]">{p.title}</span>
                    <span className="tabular-nums text-[#F15A24]">₹{p.price}</span>
                  </div>
                ))}
                {savedData.posts.map((p) => (
                  <div key={p._id} className="p-2.5 rounded-lg bg-[#FFFAF7] border border-[#EDE4DD] text-[#252525]">
                    {p.content.slice(0, 100)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------- NOTIFICATIONS ----------------
export function NotificationsPage({
  onNavigate,
}: {
  config?: IntegrationConfig | null;
  onNavigate: (page: PageId) => void;
}) {
  const { showToast } = useToast();
  const [items, setItems] = useState<
    Array<{ _id: string; title: string; message: string; type: string; linkPage: PageId; isRead: boolean; createdAt: string }>
  >([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ notifications: typeof items }>('/api/notifications');
      setItems(res.notifications);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    showToast('All notifications marked read', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Notifications</h1>
          <p className="text-xs text-[#858585]">
            In-app notifications stored persistently in browser IndexedDB (zero external push credentials required).
          </p>
        </div>
        <button
          type="button"
          onClick={markAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#EDE4DD] bg-white text-xs font-semibold hover:border-[#F15A24]"
        >
          <CheckCheck className="w-4 h-4 text-[#F15A24]" />
          Mark All Read
        </button>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-[#EDE4DD] bg-white p-10 text-center text-sm text-[#858585]">
          <Bell className="w-8 h-8 text-[#F15A24] mx-auto mb-2" />
          No notifications yet.
        </div>
      ) : (
        <div className="rounded-xl border border-[#EDE4DD] bg-white divide-y divide-[#EDE4DD]">
          {items.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => onNavigate(n.linkPage || 'dashboard')}
              className={`w-full text-left p-4 hover:bg-[#FFFAF7] flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-[#FFF0E8]/50' : ''
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-[#252525]">{n.title}</p>
                <p className="text-xs text-[#858585] mt-0.5">{n.message}</p>
              </div>
              <span className="text-[11px] text-[#858585] tabular-nums shrink-0">
                {new Date(n.createdAt).toLocaleDateString()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- SETTINGS ----------------
export function SettingsPage({
  user,
  onUserUpdate,
  config,
  onNavigate,
}: {
  user: User;
  onUserUpdate: (u: User) => void;
  config: IntegrationConfig | null;
  onNavigate: (page: PageId) => void;
}) {
  const { showToast } = useToast();
  const [notifPrefs, setNotifPrefs] = useState(
    user.notificationPrefs || { comments: true, events: true, nukkadAlerts: true, societyUpdates: true }
  );
  const [privacyPrefs, setPrivacyPrefs] = useState(
    user.privacyPrefs || { showFlatNumber: true, allowCarpoolMessages: true }
  );
  const [selectedRole, setSelectedRole] = useState<UserRole>(user.role);
  const [confirmReset, setConfirmReset] = useState(false);

  const saveSettings = async () => {
    try {
      const res = await apiFetch<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ notificationPrefs: notifPrefs, privacyPrefs }),
      });
      onUserUpdate(res.user);
      showToast('Preferences saved', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const switchDemoRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: User }>('/api/demo/switch-role', {
        method: 'POST',
        body: JSON.stringify({ role: selectedRole }),
      });
      onUserUpdate(res.user);
      showToast(`Demo interface switched to ${res.user.role}`, 'success');
      if (['Society Administrator', 'Platform Administrator'].includes(res.user.role)) {
        onNavigate('admin');
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleResetDemoDb = async () => {
    try {
      await apiFetch('/api/demo/reset-db', { method: 'POST' });
      showToast('Local IndexedDB demo data restored. Please sign in again.', 'info');
      window.location.hash = '#login';
      window.location.reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#252525]">Settings</h1>
        <p className="text-sm text-[#858585]">Notification preferences, privacy controls, and local browser storage.</p>
      </div>

      <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
        <h2 className="font-display font-bold text-base text-[#252525]">Notification Preferences</h2>
        {(['comments', 'events', 'nukkadAlerts', 'societyUpdates'] as const).map((key) => (
          <label key={key} className="flex items-center justify-between text-sm text-[#252525]">
            <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
            <input
              type="checkbox"
              checked={notifPrefs[key]}
              onChange={(e) => setNotifPrefs((p) => ({ ...p, [key]: e.target.checked }))}
              className="accent-[#F15A24]"
            />
          </label>
        ))}

        <div className="pt-4 border-t border-[#EDE4DD] space-y-3">
          <h2 className="font-display font-bold text-base text-[#252525]">Privacy Controls</h2>
          <label className="flex items-center justify-between text-sm text-[#252525]">
            <span>Show flat/house number inside approved society directory</span>
            <input
              type="checkbox"
              checked={privacyPrefs.showFlatNumber}
              onChange={(e) => setPrivacyPrefs((p) => ({ ...p, showFlatNumber: e.target.checked }))}
              className="accent-[#F15A24]"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-[#252525]">
            <span>Allow carpool seat requests from verified neighbours</span>
            <input
              type="checkbox"
              checked={privacyPrefs.allowCarpoolMessages}
              onChange={(e) => setPrivacyPrefs((p) => ({ ...p, allowCarpoolMessages: e.target.checked }))}
              className="accent-[#F15A24]"
            />
          </label>
        </div>

        <button type="button" onClick={saveSettings} className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
          Save Preferences
        </button>
      </div>

      {/* Zero-Config Local Architecture */}
      <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-2 text-xs">
        <h2 className="font-display font-bold text-base text-[#252525] mb-2">Local Browser Architecture (Zero API Keys)</h2>
        <p className="flex items-center gap-2 text-[#252525]">
          <Database className="w-4 h-4 text-[#F15A24]" />
          Primary Database: <strong>{config?.storageMode || 'IndexedDB (Dexie.js)'}</strong>
        </p>
        <p className="text-[#858585]">
          Authentication: <strong className="text-[#252525]">{config?.authMode || 'Local Demo Auth (bcryptjs)'}</strong>
        </p>
        <p className="text-[#858585]">
          Maps & Discovery: <strong className="text-[#252525]">{config?.mapProvider || 'Leaflet + OpenStreetMap'}</strong>
        </p>
        <p className="text-[#858585]">
          MITRA Assistant: <strong className="text-[#252525]">{config?.aiMode || 'Local Rule-Based Demo'}</strong>
        </p>
      </div>

      {/* Local Demo Role Switcher */}
      <form onSubmit={switchDemoRole} className="rounded-xl border border-[#EDE4DD] bg-[#FFF0E8] p-6 space-y-3">
        <h2 className="font-display font-bold text-base text-[#252525]">Local Demo Role Switcher</h2>
        <p className="text-xs text-[#252525]/80">
          For local demonstration only: switch your active role in browser IndexedDB to preview Resident, Local Business, Service Provider, Society Administrator, or Platform Administrator views. These local demo roles are not secure production permissions.
        </p>
        <div className="flex flex-wrap gap-2">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value as UserRole)}
            className="flex-1 min-w-[200px] px-3.5 py-2 rounded-lg border border-[#EDE4DD] bg-white text-sm"
          >
            <option value="Resident">Resident</option>
            <option value="Local Business">Local Business</option>
            <option value="Service Provider">Service Provider</option>
            <option value="Society Administrator">Society Administrator</option>
            <option value="Platform Administrator">Platform Administrator</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold">
            Apply Demo Role
          </button>
        </div>
      </form>

      {/* Reset Local IndexedDB Demo Data */}
      <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base text-[#252525]">Restore Seeded Demo Data</h2>
          <p className="text-xs text-[#858585]">
            Clear local browser IndexedDB edits and re-seed default neighbourhood accounts and posts.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded-lg border border-[#EDE4DD] hover:border-red-500 text-xs font-semibold text-[#252525]"
          >
            Reset Demo Database
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDemoDb}
              className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3.5 py-2 rounded-lg border border-[#EDE4DD] text-xs"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- ADMIN DASHBOARD ----------------
export function AdminPage({ user, onNavigate }: { user: User; onNavigate: (page: PageId) => void }) {
  const { showToast } = useToast();
  const [data, setData] = useState<{
    metrics: Record<string, number>;
    categoryCounts: Array<{ _id: string; count: number }>;
    users: User[];
    businesses?: Array<{ _id: string; name: string; category: string; address: string; isVerified: boolean }>;
    posts?: Array<{ _id: string; content: string; category: string; authorName: string }>;
    reports: Array<{ _id: string; targetType: string; reason: string; status: string; reporterId?: { fullName: string } }>;
    auditLogs: Array<{ _id: string; action: string; entityType: string; details: string; createdAt: string; actorId?: { fullName: string } }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<NonNullable<typeof data>>('/api/admin/overview');
      setData(res);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const verifyUser = async (id: string, status: 'verified' | 'rejected') => {
    try {
      await apiFetch(`/api/admin/users/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`User marked ${status}`, 'success');
      loadOverview();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const changeRole = async (id: string, role: UserRole) => {
    try {
      await apiFetch(`/api/admin/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      showToast('Role updated', 'success');
      loadOverview();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleBizVerify = async (id: string, isVerified: boolean) => {
    try {
      await apiFetch(`/api/businesses/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ isVerified: !isVerified }),
      });
      showToast(`Business ${!isVerified ? 'verified' : 'unverified'}`, 'success');
      loadOverview();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deletePostAdmin = async (id: string) => {
    try {
      await apiFetch(`/api/posts/${id}`, { method: 'DELETE' });
      showToast('Post removed by moderator', 'info');
      loadOverview();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const resolveReport = async (id: string, status: 'Reviewed' | 'Dismissed', hideContent: boolean) => {
    try {
      await apiFetch(`/api/admin/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, hideContent }),
      });
      showToast('Report moderated', 'success');
      loadOverview();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const downloadBackup = async () => {
    try {
      const res = await apiFetch('/api/admin/backup');
      const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nexhood-indexeddb-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('IndexedDB backup exported', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  if (loading) return <SkeletonCard lines={6} />;
  if (!data) return null;

  const maxCat = Math.max(1, ...data.categoryCounts.map((c) => c.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Admin Dashboard</h1>
          <p className="text-sm text-[#858585]">
            Local neighbourhood metrics, resident verification queue, content moderation, and audit logs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('nukkad')}
            className="px-3.5 py-2 rounded-lg border border-[#EDE4DD] bg-white text-xs font-semibold hover:border-[#F15A24]"
          >
            Moderate NUKKAD
          </button>
          <button
            type="button"
            onClick={() => onNavigate('complaints')}
            className="px-3.5 py-2 rounded-lg border border-[#EDE4DD] bg-white text-xs font-semibold hover:border-[#F15A24]"
          >
            Manage Complaints
          </button>
          <button
            type="button"
            onClick={downloadBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Export Backup
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#F15A24]/30 bg-[#FFF0E8] px-4 py-3 text-xs text-[#252525]">
        <strong>Demo Admin Mode:</strong> Roles and moderation records are stored locally in browser IndexedDB for interactive demonstration, not enforced by a remote production server.
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: data.metrics.totalUsers },
          { label: 'Verified Residents', value: data.metrics.verifiedUsers },
          { label: 'Pending Verifications', value: data.metrics.pendingVerifications },
          { label: 'Active Societies', value: data.metrics.activeSocieties },
          { label: 'Community Posts', value: data.metrics.totalPosts },
          { label: 'Local Businesses', value: data.metrics.totalBusinesses },
          { label: 'Buy & Sell Listings', value: data.metrics.totalProducts },
          { label: 'Open Complaints', value: data.metrics.openComplaints },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-[#EDE4DD] bg-white p-4">
            <p className="text-xs text-[#858585]">{m.label}</p>
            <p className="text-2xl font-bold text-[#252525] mt-1 tabular-nums">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Post Category Analytics Bar Chart */}
      <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
        <h2 className="font-display font-bold text-base text-[#252525]">Community Activity by Post Category</h2>
        {data.categoryCounts.length === 0 ? (
          <p className="text-xs text-[#858585]">No post analytics available yet.</p>
        ) : (
          <div className="space-y-2.5">
            {data.categoryCounts.map((c) => (
              <div key={c._id} className="flex items-center gap-3 text-xs">
                <span className="w-32 truncate text-[#252525] font-medium">{c._id}</span>
                <div className="flex-1 h-3 rounded bg-[#FFF0E8] overflow-hidden">
                  <div
                    className="h-full bg-[#F15A24]"
                    style={{ width: `${Math.round((c.count / maxCat) * 100)}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono font-semibold tabular-nums">{c.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* User & Verification Management Table */}
      <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4 overflow-x-auto">
        <h2 className="font-display font-bold text-base text-[#252525]">Users & Verification Queue</h2>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#EDE4DD] text-[#858585]">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Verification Note</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE4DD]">
            {data.users.map((u) => (
              <tr key={u._id} className="hover:bg-[#FFFAF7]">
                <td className="py-2.5 pr-4 font-semibold text-[#252525]">
                  {u.fullName}
                  <span className="block font-normal text-[#858585]">{u.email}</span>
                </td>
                <td className="py-2.5 pr-4">
                  {['Platform Administrator', 'Society Administrator'].includes(user.role) ? (
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u._id, e.target.value as UserRole)}
                      className="px-2 py-1 rounded border border-[#EDE4DD] bg-white text-xs"
                    >
                      <option value="Resident">Resident</option>
                      <option value="Local Business">Local Business</option>
                      <option value="Service Provider">Service Provider</option>
                      <option value="Society Administrator">Society Administrator</option>
                      <option value="Platform Administrator">Platform Administrator</option>
                    </select>
                  ) : (
                    u.role
                  )}
                </td>
                <td className="py-2.5 pr-4 font-semibold">
                  <span className={u.verificationStatus === 'verified' ? 'text-emerald-700' : 'text-[#F15A24]'}>
                    {u.verificationStatus}
                  </span>
                </td>
                <td className="py-2.5 pr-4 text-[#858585] max-w-xs truncate">{u.verificationDocNote || '—'}</td>
                <td className="py-2.5 text-right whitespace-nowrap space-x-1.5">
                  {u.verificationStatus !== 'verified' && (
                    <button
                      type="button"
                      onClick={() => verifyUser(u._id, 'verified')}
                      className="px-2.5 py-1 rounded bg-[#F15A24] text-white font-semibold"
                    >
                      Approve
                    </button>
                  )}
                  {u.verificationStatus === 'pending' && (
                    <button
                      type="button"
                      onClick={() => verifyUser(u._id, 'rejected')}
                      className="px-2.5 py-1 rounded border border-[#EDE4DD]"
                    >
                      Reject
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Business & Post Moderation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
          <h2 className="font-display font-bold text-base text-[#252525]">Local Businesses Management</h2>
          {!data.businesses || data.businesses.length === 0 ? (
            <p className="text-xs text-[#858585]">No local businesses listed.</p>
          ) : (
            <div className="divide-y divide-[#EDE4DD] max-h-64 overflow-y-auto">
              {data.businesses.map((b) => (
                <div key={b._id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#252525]">{b.name}</p>
                    <p className="text-[#858585]">{b.category} · {b.address}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBizVerify(b._id, b.isVerified)}
                    className={`px-2.5 py-1 rounded font-semibold shrink-0 ${
                      b.isVerified ? 'bg-[#FFF0E8] text-[#F15A24]' : 'bg-[#F15A24] text-white'
                    }`}
                  >
                    {b.isVerified ? 'Verified' : 'Verify'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
          <h2 className="font-display font-bold text-base text-[#252525]">Recent Community Posts Moderation</h2>
          {!data.posts || data.posts.length === 0 ? (
            <p className="text-xs text-[#858585]">No posts available.</p>
          ) : (
            <div className="divide-y divide-[#EDE4DD] max-h-64 overflow-y-auto">
              {data.posts.map((p) => (
                <div key={p._id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#252525]">{p.authorName} · {p.category}</p>
                    <p className="text-[#858585] line-clamp-2">{p.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePostAdmin(p._id)}
                    className="px-2.5 py-1 rounded border border-red-200 text-red-700 font-semibold shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reported Content & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
          <h2 className="font-display font-bold text-base text-[#252525]">Reported Content</h2>
          {data.reports.length === 0 ? (
            <p className="text-xs text-[#858585]">No open content reports.</p>
          ) : (
            data.reports.map((rep) => (
              <div key={rep._id} className="p-3 rounded-lg border border-[#EDE4DD] text-xs space-y-2">
                <p className="font-semibold text-[#252525]">
                  {rep.targetType} · Status: {rep.status}
                </p>
                <p className="text-[#858585]">{rep.reason}</p>
                {rep.status === 'Open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveReport(rep._id, 'Reviewed', true)}
                      className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold"
                    >
                      Hide Content
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveReport(rep._id, 'Dismissed', false)}
                      className="px-2.5 py-1 rounded border border-[#EDE4DD]"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
          <h2 className="font-display font-bold text-base text-[#252525]">Recent Audit Trail</h2>
          {data.auditLogs.length === 0 ? (
            <p className="text-xs text-[#858585]">No admin actions recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#EDE4DD] max-h-64 overflow-y-auto">
              {data.auditLogs.map((log) => (
                <div key={log._id} className="py-2 text-xs">
                  <p className="font-semibold text-[#252525]">
                    {log.action} · {log.entityType}
                  </p>
                  <p className="text-[#858585] tabular-nums">
                    {log.actorId?.fullName || 'Admin'} · {log.details} · {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
