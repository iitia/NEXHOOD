import { useEffect, useState } from 'react';
import { ToastProvider, useToast } from './components/ToastContext';
import { AppShell } from './components/AppShell';
import { apiFetch, setAuthToken } from './lib/api';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { FeedPage } from './pages/FeedPage';
import { SocietiesPage } from './pages/SocietiesPage';
import { EventsPage } from './pages/EventsPage';
import { NewInAreaPage, ServicesPage } from './pages/ServicesAndAreaPages';
import { JobsPage, MarketplacePage } from './pages/TradeAndJobsPages';
import { EmergencyPage, HelpPage } from './pages/CareAndSafetyPages';
import { CarpoolPage, ComplaintsPage, PetsPage, PollsPage } from './pages/CivicAndTransitPages';
import { MitraPage, NukkadPage } from './pages/NukkadAndMitraPages';
import { AdminPage, NotificationsPage, ProfilePage, SettingsPage } from './pages/AccountAndAdminPages';
import type { IntegrationConfig, PageId, User } from './types';

const PUBLIC_PAGES: PageId[] = [
  'landing',
  'login',
  'register',
  'feed',
  'societies',
  'events',
  'services',
  'new-in-area',
  'jobs',
  'marketplace',
  'help',
  'emergency',
  'polls',
  'carpool',
  'pets',
  'nukkad',
];

function parseHashPage(): PageId {
  const hash = window.location.hash.replace(/^#\/?/, '').trim() as PageId;
  const valid: PageId[] = [
    'landing',
    'login',
    'register',
    'dashboard',
    'feed',
    'societies',
    'events',
    'services',
    'new-in-area',
    'jobs',
    'marketplace',
    'help',
    'emergency',
    'polls',
    'complaints',
    'carpool',
    'pets',
    'nukkad',
    'mitra',
    'profile',
    'notifications',
    'settings',
    'admin',
  ];
  return valid.includes(hash) ? hash : 'landing';
}

function NexhoodAppInner() {
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [page, setPage] = useState<PageId>(() => parseHashPage());
  const [config, setConfig] = useState<IntegrationConfig | null>(null);

  const navigate = (next: PageId) => {
    setPage(next);
    window.location.hash = next === 'landing' ? '' : `#${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHash = () => setPage(parseHashPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    Promise.all([
      apiFetch<IntegrationConfig>('/api/config/integrations').then(setConfig).catch(() => {}),
      apiFetch<{ user: User }>('/api/auth/me')
        .then((res) => {
          setUser(res.user);
          if (window.location.hash === '#login' || window.location.hash === '#register') {
            navigate('dashboard');
          }
        })
        .catch(() => {
          setUser(null);
        }),
    ]).finally(() => setBooting(false));
  }, []);

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    showToast('Signed out safely', 'info');
    navigate('landing');
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#FFFAF7] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#F15A24] border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#858585]">Loading NEXHOOD...</p>
        </div>
      </div>
    );
  }

  // Protected route gate for account/private pages only
  const effectivePage: PageId = !user && !PUBLIC_PAGES.includes(page) ? 'login' : page;

  if (effectivePage === 'landing') {
    return <LandingPage user={user} onNavigate={navigate} />;
  }

  if (effectivePage === 'login') {
    return (
      <LoginPage
        onNavigate={navigate}
        onSuccess={(u) => {
          setUser(u);
          navigate('dashboard');
        }}
      />
    );
  }

  if (effectivePage === 'register') {
    return (
      <RegisterPage
        onNavigate={navigate}
        onSuccess={(u) => {
          setUser(u);
          navigate('dashboard');
        }}
      />
    );
  }

  const isAdmin = Boolean(user && ['Society Administrator', 'Platform Administrator'].includes(user.role));

  return (
    <AppShell user={user} currentPage={effectivePage} onNavigate={navigate} onLogout={handleLogout}>
      {effectivePage === 'dashboard' && user && <DashboardPage user={user} onNavigate={navigate} />}
      {effectivePage === 'feed' && <FeedPage user={user} />}
      {effectivePage === 'societies' && <SocietiesPage user={user} />}
      {effectivePage === 'events' && <EventsPage />}
      {effectivePage === 'services' && <ServicesPage />}
      {effectivePage === 'new-in-area' && <NewInAreaPage config={config} />}
      {effectivePage === 'jobs' && <JobsPage user={user} />}
      {effectivePage === 'marketplace' && <MarketplacePage user={user} />}
      {effectivePage === 'help' && <HelpPage user={user} />}
      {effectivePage === 'emergency' && <EmergencyPage />}
      {effectivePage === 'polls' && <PollsPage />}
      {effectivePage === 'complaints' && user && <ComplaintsPage user={user} />}
      {effectivePage === 'carpool' && <CarpoolPage user={user} />}
      {effectivePage === 'pets' && <PetsPage user={user} />}
      {effectivePage === 'nukkad' && <NukkadPage user={user} />}
      {effectivePage === 'mitra' && user && <MitraPage user={user} />}
      {effectivePage === 'profile' && user && <ProfilePage user={user} onUserUpdate={setUser} onNavigate={navigate} />}
      {effectivePage === 'notifications' && user && <NotificationsPage config={config} onNavigate={navigate} />}
      {effectivePage === 'settings' && user && (
        <SettingsPage user={user} onUserUpdate={setUser} config={config} onNavigate={navigate} />
      )}
      {effectivePage === 'admin' && user &&
        (isAdmin ? (
          <AdminPage user={user} onNavigate={navigate} />
        ) : (
          <div className="rounded-xl border border-[#EDE4DD] bg-white p-8 text-center space-y-2">
            <h2 className="font-display font-bold text-lg text-[#252525]">Administrator Access Required</h2>
            <p className="text-sm text-[#858585]">
              Only Society Administrators and Platform Administrators can access the moderation dashboard.
            </p>
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="mt-2 px-4 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
            >
              Open Settings
            </button>
          </div>
        ))}
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <NexhoodAppInner />
    </ToastProvider>
  );
}
