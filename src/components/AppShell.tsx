import React, { useEffect, useState } from 'react';
import {
  Bell,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  Car,
  Compass,
  FileWarning,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  PawPrint,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Settings,
  User as UserIcon,
  Vote,
  Wrench,
  X,
} from 'lucide-react';
import { BrandWordmark } from './BrandLogo';
import { apiFetch } from '../lib/api';
import type { PageId, User } from '../types';

interface NavGroup {
  label: string;
  items: Array<{
    id: PageId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Neighbourhood',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'feed', label: 'Community Feed', icon: MessageSquare },
      { id: 'nukkad', label: 'NUKKAD News', icon: Newspaper },
      { id: 'mitra', label: 'MITRA AI', icon: Bot },
      { id: 'societies', label: 'Societies', icon: Building2 },
    ],
  },
  {
    label: 'Local Discovery & Trade',
    items: [
      { id: 'events', label: 'Activity Hub', icon: Calendar },
      { id: 'services', label: 'Local Services', icon: Wrench },
      { id: 'new-in-area', label: 'New in Your Area', icon: Compass },
      { id: 'marketplace', label: 'Buy & Sell', icon: ShoppingBag },
      { id: 'jobs', label: 'Local Jobs', icon: Briefcase },
    ],
  },
  {
    label: 'Civic, Care & Transit',
    items: [
      { id: 'help', label: 'Community Help', icon: HeartHandshake },
      { id: 'emergency', label: 'Emergency Center', icon: ShieldAlert },
      { id: 'polls', label: 'Community Polls', icon: Vote },
      { id: 'complaints', label: 'Complaint Tracker', icon: FileWarning },
      { id: 'carpool', label: 'Carpool', icon: Car },
      { id: 'pets', label: 'Pet Community', icon: PawPrint },
    ],
  },
  {
    label: 'Account',
    items: [
      { id: 'profile', label: 'Profile', icon: UserIcon },
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'admin', label: 'Admin Dashboard', icon: ShieldCheck, adminOnly: true },
    ],
  },
];

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  linkPage: PageId;
  isRead: boolean;
  createdAt: string;
}

export function AppShell({
  user,
  currentPage,
  onNavigate,
  onLogout,
  children,
}: {
  user: User | null;
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const isAdmin = user && ['Platform Administrator', 'Society Administrator'].includes(user.role);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadNotifs = async () => {
      try {
        const res = await apiFetch<{ notifications: NotificationItem[]; unreadCount: number }>(
          '/api/notifications'
        );
        if (active) {
          setNotifications(res.notifications);
          setUnreadCount(res.unreadCount);
        }
      } catch {
        // Ignore silent background poll error
      }
    };
    loadNotifs();
    const timer = setInterval(loadNotifs, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user, currentPage]);

  const markAllRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const pageLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === currentPage)?.label || 'NEXHOOD';

  const handleNav = (id: PageId) => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
    onNavigate(id);
  };

  return (
    <div className="min-h-screen flex bg-[#FFFAF7] text-[#252525]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-[#EDE4DD] bg-white sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center border-b border-[#EDE4DD]">
          <BrandWordmark onClick={() => handleNav(user ? 'dashboard' : 'landing')} />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                <p className="px-3 mb-1.5 text-[11px] font-semibold text-[#858585] tracking-wide">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = currentPage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#FFF0E8] text-[#F15A24] font-semibold'
                            : 'text-[#252525] hover:bg-[#FFFAF7] hover:text-[#F15A24]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F15A24]' : 'text-[#858585]'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EDE4DD]">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleNav('profile')}
                className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80"
              >
                <img
                  src={user.avatarUrl || '/src/assets/images/avatar_resident_default_1796055906238.jpg'}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover border border-[#EDE4DD] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#252525] truncate">{user.fullName}</p>
                  <p className="text-[11px] text-[#858585] truncate">{user.role}</p>
                </div>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg text-[#858585] hover:text-[#F15A24] hover:bg-[#FFF0E8] transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className="w-full py-2 px-4 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold transition-colors"
            >
              Sign In
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-[#EDE4DD] px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#252525] hover:bg-[#FFF0E8]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandWordmark onClick={() => handleNav(user ? 'dashboard' : 'landing')} />
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm">
              <button
                type="button"
                onClick={() => handleNav('landing')}
                className="text-[#858585] hover:text-[#F15A24] transition-colors"
              >
                NEXHOOD
              </button>
              <span className="text-[#EDE4DD]">/</span>
              <span className="font-semibold text-[#252525]">{pageLabel}</span>
              {user && (
                <>
                  <span className="text-[#EDE4DD]">·</span>
                  <span className="text-xs text-[#858585]">{user.neighbourhood}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('mitra')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EDE4DD] bg-[#FFFAF7] hover:border-[#F15A24] text-xs font-semibold text-[#252525] transition-colors whitespace-nowrap"
                >
                  <Bot className="w-3.5 h-3.5 text-[#F15A24]" />
                  Ask MITRA
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    className="relative p-2 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] text-[#252525] transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F15A24] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border border-[#EDE4DD] rounded-xl shadow-xl z-40 overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#EDE4DD] flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#252525]">Notifications</span>
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-medium text-[#F15A24] hover:underline"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-[#EDE4DD]">
                        {notifications.length === 0 ? (
                          <p className="p-4 text-xs text-[#858585] text-center">No notifications yet.</p>
                        ) : (
                          notifications.slice(0, 6).map((n) => (
                            <button
                              key={n._id}
                              type="button"
                              onClick={() => handleNav(n.linkPage || 'notifications')}
                              className={`w-full text-left px-4 py-3 hover:bg-[#FFFAF7] transition-colors ${
                                !n.isRead ? 'bg-[#FFF0E8]/60' : ''
                              }`}
                            >
                              <p className="text-xs font-semibold text-[#252525]">{n.title}</p>
                              <p className="text-xs text-[#858585] mt-0.5 line-clamp-2">{n.message}</p>
                            </button>
                          ))
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleNav('notifications')}
                        className="w-full py-2.5 text-xs font-semibold text-[#F15A24] bg-[#FFFAF7] border-t border-[#EDE4DD] hover:bg-[#FFF0E8]"
                      >
                        View all notifications
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className="px-3.5 py-2 text-sm font-medium text-[#252525] hover:text-[#F15A24] whitespace-nowrap"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('register')}
                  className="px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold whitespace-nowrap"
                >
                  Get Started
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (compact <=15% mobile height cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 h-14 bg-white border-t border-[#EDE4DD] z-30 flex items-center justify-around px-2"
      >
        {[
          { id: 'dashboard' as PageId, label: 'Home', icon: Home },
          { id: 'feed' as PageId, label: 'Feed', icon: MessageSquare },
          { id: 'nukkad' as PageId, label: 'NUKKAD', icon: Newspaper },
          { id: 'mitra' as PageId, label: 'MITRA', icon: Bot },
          { id: 'services' as PageId, label: 'Services', icon: Wrench },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = currentPage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNav(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-lg min-w-[54px] ${
                active ? 'text-[#F15A24]' : 'text-[#858585]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-[#EDE4DD] z-10">
            <div className="px-4 h-16 flex items-center justify-between border-b border-[#EDE4DD]">
              <BrandWordmark onClick={() => handleNav('dashboard')} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-[#858585] hover:text-[#252525]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {NAV_GROUPS.map((group) => {
                const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
                if (visibleItems.length === 0) return null;
                return (
                  <div key={group.label}>
                    <p className="px-3 mb-1.5 text-[11px] font-semibold text-[#858585]">
                      {group.label}
                    </p>
                    <div className="space-y-0.5">
                      {visibleItems.map((item) => {
                        const Icon = item.icon;
                        const active = currentPage === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNav(item.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                              active ? 'bg-[#FFF0E8] text-[#F15A24] font-semibold' : 'text-[#252525]'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            {user && (
              <div className="p-4 border-t border-[#EDE4DD]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full py-2 px-4 rounded-lg border border-[#EDE4DD] text-sm font-semibold text-[#252525] flex items-center justify-center gap-2 hover:bg-[#FFF0E8]"
                >
                  <LogOut className="w-4 h-4 text-[#F15A24]" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
