import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Building2,
  Calendar,
  FileWarning,
  HeartHandshake,
  Newspaper,
  ShieldCheck,
  ShoppingBag,
  Vote,
  Wrench,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SkeletonCard } from '../components/ToastContext';
import type { PageId, PublicStats, User } from '../types';

export function DashboardPage({
  user,
  onNavigate,
}: {
  user: User;
  onNavigate: (page: PageId) => void;
}) {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [events, setEvents] = useState<Array<{ _id: string; title: string; startAt: string; location: string }>>([]);
  const [news, setNews] = useState<Array<{ _id: string; title: string; status: string; category: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<PublicStats>('/api/public/stats'),
      apiFetch<{ events: Array<{ _id: string; title: string; startAt: string; location: string }> }>('/api/events'),
      apiFetch<{ reports: Array<{ _id: string; title: string; status: string; category: string }> }>('/api/news'),
    ])
      .then(([s, ev, nw]) => {
        setStats(s);
        setEvents(ev.events.slice(0, 3));
        setNews(nw.reports.slice(0, 3));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const quickModules: Array<{
    id: PageId;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'feed', title: 'Community Feed', desc: 'Share posts, photos & recommendations', icon: Building2 },
    { id: 'mitra', title: 'MITRA AI Assistant', desc: 'Smart local search, translation & digests', icon: Bot },
    { id: 'nukkad', title: 'NUKKAD News', desc: 'Verified hyperlocal street updates', icon: Newspaper },
    { id: 'services', title: 'Local Services', desc: 'Electricians, plumbers & home pros', icon: Wrench },
    { id: 'marketplace', title: 'Buy & Sell', desc: 'Trade items safely with neighbours', icon: ShoppingBag },
    { id: 'help', title: 'Community Help', desc: 'Blood donation, medical & elder care', icon: HeartHandshake },
    { id: 'polls', title: 'Community Polls', desc: 'One-resident-one-vote decisions', icon: Vote },
    { id: 'complaints', title: 'Complaint Tracker', desc: 'Track society & civic tickets', icon: FileWarning },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting & Verification Status */}
      <div className="rounded-2xl border border-[#EDE4DD] bg-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#858585]">
            {user.neighbourhood} · {user.role}
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#252525] mt-1">
            Namaste, {user.fullName}
          </h1>
          <p className="text-sm text-[#858585] mt-1">
            Pehle Padosi, Phir Duniya. Stay connected with verified updates around your block.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.verificationStatus !== 'verified' ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFF0E8] border border-[#F15A24]/30 text-sm font-semibold text-[#F15A24] hover:bg-[#F15A24] hover:text-white transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              {user.verificationStatus === 'pending'
                ? 'Verification Pending Review'
                : 'Request Resident Verification'}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#FFF0E8] text-xs font-semibold text-[#252525]">
              <ShieldCheck className="w-4 h-4 text-[#F15A24]" />
              Verified Resident
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('mitra')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold transition-colors"
          >
            <Bot className="w-4 h-4" />
            Ask MITRA
          </button>
        </div>
      </div>

      {/* Live Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Verified Neighbours', value: stats?.verifiedCount ?? '—' },
          { label: 'Active Societies', value: stats?.societiesCount ?? '—' },
          { label: 'Local Services', value: stats?.servicesCount ?? '—' },
          { label: 'Community Posts', value: stats?.postsCount ?? '—' },
        ].map((metric) => (
          <div key={metric.label} className="rounded-xl border border-[#EDE4DD] bg-white p-5">
            <p className="text-xs text-[#858585]">{metric.label}</p>
            <p className="text-2xl font-bold text-[#252525] mt-1 tabular-nums">{metric.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Launchpad */}
      <div>
        <h2 className="font-display font-bold text-lg text-[#252525] mb-3">Neighbourhood Ecosystem</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="text-left rounded-xl border border-[#EDE4DD] bg-white p-5 hover:border-[#F15A24] transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-[#FFF0E8] text-[#F15A24] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#858585] group-hover:text-[#F15A24] transition-colors" />
                </div>
                <p className="font-semibold text-sm text-[#252525] mt-3">{mod.title}</p>
                <p className="text-xs text-[#858585] mt-1">{mod.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upcoming Events & NUKKAD Snapshot */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#EDE4DD] bg-white p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#F15A24]" />
                <h3 className="font-display font-bold text-base text-[#252525]">Upcoming Activities</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="text-xs font-semibold text-[#F15A24] hover:underline"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-[#EDE4DD]">
              {events.map((ev) => (
                <div key={ev._id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-[#252525]">{ev.title}</p>
                  <p className="text-xs text-[#858585] mt-0.5 tabular-nums">
                    {new Date(ev.startAt).toLocaleDateString()} · {ev.location}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#EDE4DD] bg-white p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-[#F15A24]" />
                <h3 className="font-display font-bold text-base text-[#252525]">Latest NUKKAD Reports</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('nukkad')}
                className="text-xs font-semibold text-[#F15A24] hover:underline"
              >
                Open NUKKAD
              </button>
            </div>
            <div className="divide-y divide-[#EDE4DD]">
              {news.map((item) => (
                <div key={item._id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-[#252525]">{item.title}</p>
                  <p className="text-xs text-[#858585] mt-0.5">
                    {item.category} ·{' '}
                    <span className={item.status === 'Verified' ? 'text-emerald-700 font-semibold' : 'text-[#F15A24]'}>
                      {item.status}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
