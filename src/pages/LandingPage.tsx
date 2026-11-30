import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  Newspaper,
  ShieldAlert,
  Store,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { BrandWordmark, OFFICIAL_LOGO_URL } from '../components/BrandLogo';
import { apiFetch } from '../lib/api';
import type { PageId, PublicStats, User } from '../types';

export function LandingPage({
  user,
  onNavigate,
}: {
  user: User | null;
  onNavigate: (page: PageId) => void;
}) {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [legalModal, setLegalModal] = useState<'contact' | 'privacy' | 'terms' | null>(null);

  useEffect(() => {
    apiFetch<PublicStats>('/api/public/stats')
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFAF7] text-[#252525]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#EDE4DD]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <BrandWordmark onClick={() => onNavigate('landing')} />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#252525]" aria-label="Landing sections">
            <a href="#features" className="hover:text-[#F15A24] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#mitra-nukkad" className="hover:text-[#F15A24] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              MITRA & NUKKAD
            </a>
            <a href="#how-it-works" className="hover:text-[#F15A24] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-[#F15A24] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              For Residents
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'register')}
              className="px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#F15A24] tracking-wide mb-3">
              Pehle Padosi, Phir Duniya. · Next Generation Neighborhood
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.08] tracking-tight text-[#252525] text-balance">
              Your Neighbourhood. One Connected Community.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#858585] leading-relaxed max-w-xl">
              NEXHOOD brings verified residents, residential societies, trusted local plumbers and shops, hyperlocal NUKKAD alerts, and MITRA AI into one warm, private neighbourhood ecosystem.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onNavigate(user ? 'dashboard' : 'register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold transition-colors"
              >
                {user ? 'Go to My Neighbourhood' : 'Get Started'}
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#EDE4DD] bg-white hover:border-[#F15A24] text-[#252525] text-sm font-semibold transition-colors"
              >
                Explore Community
              </button>
            </div>

            <p className="mt-6 text-xs text-[#858585]">
              Connecting People. Building Communities. · Role-based demo verification · Persistent browser IndexedDB storage
            </p>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="relative rounded-2xl overflow-hidden border border-[#EDE4DD] bg-white flex-1 min-h-[280px]">
              <img
                src="/src/assets/images/hero_nexhood_community_1796055903485.jpg"
                alt="Sunlit Indian residential society courtyard where neighbours gather"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent flex items-end p-6">
                <div className="flex items-center gap-4 bg-white/95 backdrop-blur rounded-xl p-3 border border-[#EDE4DD] max-w-md">
                  <img
                    src={OFFICIAL_LOGO_URL}
                    alt="NEXHOOD Official Emblem"
                    referrerPolicy="no-referrer"
                    className="w-20 h-12 object-contain rounded-lg shrink-0"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#252525]">NEXHOOD</p>
                    <p className="text-xs text-[#858585]">Pehle Padosi, Phir Duniya.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Live Database Statistics Row */}
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-b border-[#EDE4DD] py-6 bg-white rounded-xl px-6">
          <div>
            <p className="text-xs text-[#858585]">Registered Neighbours</p>
            <p className="text-2xl font-bold text-[#252525] mt-1 tabular-nums">
              {stats ? stats.residentsCount : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#858585]">Verified Residents</p>
            <p className="text-2xl font-bold text-[#F15A24] mt-1 tabular-nums">
              {stats ? stats.verifiedCount : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#858585]">Residential Societies</p>
            <p className="text-2xl font-bold text-[#252525] mt-1 tabular-nums">
              {stats ? stats.societiesCount : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#858585]">Local Services & Shops</p>
            <p className="text-2xl font-bold text-[#252525] mt-1 tabular-nums">
              {stats ? stats.servicesCount + stats.businessesCount : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Product Feature Showcase (Bento Grid) */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-14 border-t border-[#EDE4DD]">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#F15A24] tracking-wide">Everything Hyperlocal</p>
          <h2 className="font-display font-bold text-3xl text-[#252525] mt-2 text-balance">
            Built for how Indian neighbourhoods actually live and help each other
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="md:col-span-2 text-left rounded-xl border border-[#EDE4DD] bg-white p-6 hover:border-[#F15A24] transition-colors"
          >
            <div className="flex items-center justify-between">
              <Users className="w-5 h-5 text-[#F15A24]" />
              <span className="text-xs font-medium text-[#858585]">Community Feed · Polls · Help</span>
            </div>
            <h3 className="font-display font-bold text-xl text-[#252525] mt-4">
              Verified Social Feed & Society Communities
            </h3>
            <p className="text-sm text-[#858585] mt-2 leading-relaxed">
              Share recommendations, coordinate blood donation or senior support, run one-resident-one-vote polls, and manage gated society maintenance notices privately inside approved member boards.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="text-left rounded-xl border border-[#EDE4DD] bg-white p-6 hover:border-[#F15A24] transition-colors"
          >
            <Wrench className="w-5 h-5 text-[#F15A24]" />
            <h3 className="font-display font-bold text-xl text-[#252525] mt-4">
              Trusted Local Services
            </h3>
            <p className="text-sm text-[#858585] mt-2 leading-relaxed">
              Neighbour-reviewed electricians, plumbers, AC technicians, tutors, and mechanics with transparent visit charges.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="text-left rounded-xl border border-[#EDE4DD] bg-white p-6 hover:border-[#F15A24] transition-colors"
          >
            <Store className="w-5 h-5 text-[#F15A24]" />
            <h3 className="font-display font-bold text-xl text-[#252525] mt-4">
              Buy, Sell & Local Jobs
            </h3>
            <p className="text-sm text-[#858585] mt-2 leading-relaxed">
              Pass along furniture, bicycles, and electronics to people two lanes away, or hire locally within walking distance.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="text-left rounded-xl border border-[#EDE4DD] bg-white p-6 hover:border-[#F15A24] transition-colors"
          >
            <Calendar className="w-5 h-5 text-[#F15A24]" />
            <h3 className="font-display font-bold text-xl text-[#252525] mt-4">
              Activity Hub, Carpool & Pets
            </h3>
            <p className="text-sm text-[#858585] mt-2 leading-relaxed">
              Organize Sunday badminton, share daily office commutes safely, and reunite lost pets quickly.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="text-left rounded-xl border border-[#EDE4DD] bg-white p-6 hover:border-[#F15A24] transition-colors"
          >
            <ShieldAlert className="w-5 h-5 text-[#F15A24]" />
            <h3 className="font-display font-bold text-xl text-[#252525] mt-4">
              Complaints & Emergency Support
            </h3>
            <p className="text-sm text-[#858585] mt-2 leading-relaxed">
              Log civic issues with unique tracking IDs and access verified national helplines alongside personal family contacts.
            </p>
          </button>
        </div>
      </section>

      {/* MITRA AI & NUKKAD Spotlight */}
      <section id="mitra-nukkad" className="max-w-7xl mx-auto px-6 py-14 border-t border-[#EDE4DD]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="rounded-2xl border border-[#EDE4DD] bg-white overflow-hidden flex flex-col">
            <img
              src="/src/assets/images/feature_nukkad_news_1796055904529.jpg"
              alt="Morning chai and community notice board at NUKKAD corner"
              referrerPolicy="no-referrer"
              className="h-56 w-full object-cover"
            />
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F15A24]">
                  <Newspaper className="w-4 h-4" />
                  <span>NUKKAD · Hyperlocal News & Alerts</span>
                </div>
                <h3 className="font-display font-bold text-2xl text-[#252525] mt-2">
                  Verified street-level news without WhatsApp rumours
                </h3>
                <p className="text-sm text-[#858585] mt-3 leading-relaxed">
                  Residents report water maintenance, road diversions, and civic alerts. Reports undergo MITRA AI spam/duplicate screening and human moderator review before earning a Verified News badge.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('nukkad')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F15A24] hover:underline"
              >
                Open NUKKAD Desk <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EDE4DD] bg-[#FFF0E8] p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F15A24]">
                <Bot className="w-4 h-4" />
                <span>MITRA AI · Your Neighbourhood Assistant</span>
              </div>
              <h3 className="font-display font-bold text-2xl text-[#252525] mt-2">
                Ask anything about your block in plain English or Hindi
              </h3>
              <p className="text-sm text-[#252525]/80 mt-3 leading-relaxed">
                MITRA searches verified local providers, summarizes daily NUKKAD digests, translates society circulars, flags suspicious forward messages, and guides residents during emergencies.
              </p>

              <div className="mt-6 space-y-3 bg-white rounded-xl border border-[#EDE4DD] p-4">
                <p className="text-xs font-medium text-[#858585]">Sample resident query</p>
                <p className="text-sm font-semibold text-[#252525]">
                  “Any verified electrician available today in Sector 4 and what’s today’s water update?”
                </p>
                <div className="pt-2 border-t border-[#EDE4DD] text-xs text-[#858585]">
                  MITRA pulls live, locally stored records from your neighbourhood and formats a concise answer with visit rates and verified NUKKAD updates.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(user ? 'mitra' : 'register')}
              className="mt-6 w-fit inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold transition-colors"
            >
              Chat with MITRA AI <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-14 border-t border-[#EDE4DD]">
        <h2 className="font-display font-bold text-3xl text-[#252525]">How NEXHOOD Works</h2>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01. Register & Choose Role',
              body: 'Sign up as a Resident, Local Business, Service Provider, or Society Administrator. Your profile starts unverified until reviewed.',
            },
            {
              step: '02. Verify Your Address',
              body: 'Submit your flat or street note for society or platform admin approval to unlock sensitive community help contacts and verified voting.',
            },
            {
              step: '03. Connect & Participate',
              body: 'Join society boards, RSVP to activities, hire trusted neighbours, log tracked civic issues, and stay informed via NUKKAD and MITRA.',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-[#EDE4DD] bg-white p-6">
              <h3 className="font-display font-bold text-lg text-[#F15A24]">{item.step}</h3>
              <p className="text-sm text-[#858585] mt-2 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits for Residents & Local Businesses */}
      <section id="benefits" className="max-w-7xl mx-auto px-6 py-14 border-t border-[#EDE4DD]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-xl border border-[#EDE4DD] bg-white p-7">
            <Building2 className="w-5 h-5 text-[#F15A24]" />
            <h3 className="font-display font-bold text-2xl text-[#252525] mt-3">
              Benefits for Residents & Societies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#252525]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F15A24] mt-0.5 shrink-0" />
                Private member-only society announcements, maintenance logs, and rules.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F15A24] mt-0.5 shrink-0" />
                Protected phone privacy on carpools and verified-only community help requests.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F15A24] mt-0.5 shrink-0" />
                Transparent complaint tracking with timestamped RWA status updates.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#EDE4DD] bg-white p-7">
            <Store className="w-5 h-5 text-[#F15A24]" />
            <h3 className="font-display font-bold text-2xl text-[#252525] mt-3">
              Benefits for Local Businesses & Pros
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#252525]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F15A24] mt-0.5 shrink-0" />
                Get discovered in “New in Your Area” and Services by residents within walking distance.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F15A24] mt-0.5 shrink-0" />
                Build lasting neighbourhood trust through authentic resident reviews and verification.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F15A24] mt-0.5 shrink-0" />
                Hire nearby staff quickly via Local Jobs without paying middleman aggregator fees.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Clearly Identified Sample Testimonials */}
      <section className="max-w-7xl mx-auto px-6 py-14 border-t border-[#EDE4DD]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display font-bold text-3xl text-[#252525]">Community Voices</h2>
          <span className="text-xs font-medium text-[#858585]">
            Sample neighbourhood stories illustrating typical platform workflows
          </span>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              quote:
                'Before NEXHOOD, urgent blood requests got buried under 200 morning-wish forwards. Now verified neighbours respond within minutes.',
              name: 'Kavita Deshmukh',
              role: 'Sample Resident · Gulmohar Greens',
            },
            {
              quote:
                'Listing our morning bakery in New in Your Area brought 40+ regular walking customers from the next two lanes in our first month.',
              name: 'Suresh Menon',
              role: 'Sample Local Business · Filter Coffee & Bakes',
            },
            {
              quote:
                'Having one-resident-one-vote polls and tracked maintenance tickets cut our society WhatsApp friction in half.',
              name: 'Arjun Malhotra',
              role: 'Sample Society Administrator · Banyan Enclave',
            },
          ].map((t) => (
            <div key={t.name} className="rounded-xl border border-[#EDE4DD] bg-white p-6 flex flex-col justify-between">
              <p className="text-sm text-[#252525] leading-relaxed">“{t.quote}”</p>
              <div className="mt-5 pt-4 border-t border-[#EDE4DD]">
                <p className="text-sm font-semibold text-[#252525]">{t.name}</p>
                <p className="text-xs text-[#858585]">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#EDE4DD] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandWordmark onClick={() => onNavigate('landing')} showTagline />
            <p className="text-xs text-[#858585] mt-2">
              Connecting People. Building Communities. © {new Date().getFullYear()} NEXHOOD.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-[#858585]">
            <button type="button" onClick={() => setLegalModal('contact')} className="hover:text-[#F15A24]">
              Contact
            </button>
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#F15A24]">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#F15A24]">
              Terms of Use
            </button>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#EDE4DD] max-w-lg w-full p-6">
            <div className="flex items-center justify-between border-b border-[#EDE4DD] pb-3">
              <h3 className="font-display font-bold text-lg text-[#252525] capitalize">
                {legalModal === 'contact' ? 'Contact NEXHOOD' : legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1 text-[#858585] hover:text-[#252525]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 text-sm text-[#858585] space-y-3 leading-relaxed">
              {legalModal === 'contact' && (
                <p>
                  Neighbourhood support & RWA onboarding desk: support@nexhood.in · Indiranagar Sector 4 Community Hub, Bengaluru.
                </p>
              )}
              {legalModal === 'privacy' && (
                <p>
                  NEXHOOD restricts personal phone numbers and private society documents by default. Sensitive help-request contacts are masked for unverified accounts, and location sharing requires explicit user consent.
                </p>
              )}
              {legalModal === 'terms' && (
                <p>
                  Residents must provide truthful neighbourhood details for verification. Unverified reports in NUKKAD are clearly labeled as Pending Review and must not be misrepresented as verified civic advisories.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
