import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ImagePlus,
  Newspaper,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { apiFetch, uploadImageFile } from '../lib/api';
import { EmptyState, SkeletonCard, useToast } from '../components/ToastContext';
import type { User } from '../types';

// ---------------- NUKKAD NEWS & ALERTS ----------------
interface NewsItem {
  _id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  locationDetail: string;
  imageUrl?: string;
  status: 'Pending Review' | 'Verified' | 'Flagged' | 'Rejected';
  moderationNote?: string;
  aiAssessment?: { spamRisk: string; isPotentialDuplicate: boolean; summaryNote: string };
  reporterId?: { fullName: string; verificationStatus: string };
  verifiedBy?: { fullName: string; role: string } | null;
  createdAt: string;
}

const NEWS_CATS = ['All', 'Traffic & Roads', 'Power & Water', 'Civic Update', 'Safety Alert', 'Weather & Trees', 'Local Event'];

export function NukkadPage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [reports, setReports] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [showSubmit, setShowSubmit] = useState(false);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [newsCat, setNewsCat] = useState('Traffic & Roads');
  const [locationDetail, setLocationDetail] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const isMod = Boolean(
    user && ['Society Administrator', 'Platform Administrator'].includes(user.role)
  );

  const loadNews = async () => {
    setLoading(true);
    try {
      const q = category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
      const res = await apiFetch<{ reports: NewsItem[] }>(`/api/news${q}`);
      setReports(res.reports);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews();
  }, [category]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      setImageUrl(url);
      showToast('Photo uploaded', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/news', {
        method: 'POST',
        body: JSON.stringify({ title, summary, content, category: newsCat, locationDetail, imageUrl }),
      });
      showToast('Report submitted for moderator verification (marked Pending Review).', 'success');
      setShowSubmit(false);
      setTitle('');
      setSummary('');
      setContent('');
      setLocationDetail('');
      setImageUrl('');
      loadNews();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const moderate = async (id: string, status: NewsItem['status']) => {
    try {
      await apiFetch(`/api/news/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status, moderationNote: `Reviewed by ${user?.fullName || 'Moderator'}` }),
      });
      showToast(`Report marked ${status}`, 'success');
      loadNews();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const verifiedToday = reports.filter((r) => r.status === 'Verified');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">NUKKAD — Hyperlocal News & Alerts</h1>
          <p className="text-sm text-[#858585]">
            User-submitted street reports screened locally and confirmed by human moderators before receiving a Verified badge.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSubmit((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Report Local News
        </button>
      </div>

      {/* Daily Verified Digest */}
      {verifiedToday.length > 0 && (
        <div className="rounded-xl border border-[#EDE4DD] bg-[#FFF0E8] p-5">
          <p className="text-xs font-semibold text-[#F15A24]">Verified NUKKAD Digest</p>
          <ul className="mt-2 space-y-1.5 text-xs text-[#252525]">
            {verifiedToday.slice(0, 3).map((v) => (
              <li key={v._id} className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>{v.title}</strong> — {v.summary}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showSubmit && (
        <form onSubmit={submitReport} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">Submit NUKKAD Report</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <select
              value={newsCat}
              onChange={(e) => setNewsCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {NEWS_CATS.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="One-line summary"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <input
            type="text"
            value={locationDetail}
            onChange={(e) => setLocationDetail(e.target.value)}
            placeholder="Exact street / crossroad"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <textarea
            rows={3}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Detailed factual report..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs font-medium cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#F15A24]" />
              {imageUrl ? 'Photo Attached' : 'Attach Photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="hidden" />
            </label>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Submit for Review
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg w-fit">
        {NEWS_CATS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              category === c ? 'bg-white text-[#F15A24] font-semibold shadow-sm' : 'text-[#252525]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : reports.length === 0 ? (
        <EmptyState icon={Newspaper} title="No NUKKAD reports in this category" description="Submit a verified street or utility update." />
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <article key={r._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#858585]">
                    {r.category} · {r.locationDetail || 'Sector 4'} ·{' '}
                    <span className="tabular-nums">{new Date(r.createdAt).toLocaleString()}</span>
                  </p>
                  <h3 className="font-display font-bold text-lg text-[#252525] mt-1">{r.title}</h3>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  {r.status === 'Verified' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> Verified News
                    </span>
                  ) : r.status === 'Flagged' ? (
                    <span className="inline-flex items-center gap-1 text-red-700">
                      <AlertTriangle className="w-4 h-4" /> Flagged for Review
                    </span>
                  ) : (
                    <span className="text-[#F15A24]">Unverified · Pending Moderator Review</span>
                  )}
                </div>
              </div>

              <p className="text-sm text-[#252525] font-medium">{r.summary}</p>
              <p className="text-sm text-[#858585] leading-relaxed">{r.content}</p>

              {r.imageUrl && (
                <img src={r.imageUrl} alt={r.title} referrerPolicy="no-referrer" className="max-h-60 w-full object-cover rounded-lg border border-[#EDE4DD]" />
              )}

              {r.aiAssessment?.summaryNote && (
                <p className="text-xs text-[#858585] bg-[#FFFAF7] border border-[#EDE4DD] rounded-lg px-3 py-2">
                  MITRA Screening: Spam risk <strong>{r.aiAssessment.spamRisk}</strong>
                  {r.aiAssessment.isPotentialDuplicate ? ' · Potential duplicate detected' : ''} · {r.aiAssessment.summaryNote}
                </p>
              )}

              <div className="pt-2 border-t border-[#EDE4DD] flex flex-wrap items-center justify-between gap-2 text-xs text-[#858585]">
                <span>
                  Reported by {r.reporterId?.fullName}
                  {r.verifiedBy ? ` · Verified by ${r.verifiedBy.fullName}` : ''}
                </span>
                {isMod && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => moderate(r._id, 'Verified')}
                      className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => moderate(r._id, 'Flagged')}
                      className="px-2.5 py-1 rounded border border-[#EDE4DD] text-[#252525]"
                    >
                      Flag
                    </button>
                    <button
                      type="button"
                      onClick={() => moderate(r._id, 'Rejected')}
                      className="px-2.5 py-1 rounded border border-red-200 text-red-700"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- MITRA AI ASSISTANT ----------------
interface ConversationItem {
  _id: string;
  title: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string; demoMode?: boolean; createdAt: string }>;
}

export function MitraPage({ user }: { user: User }) {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationItem | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const loadConversations = async () => {
    try {
      const res = await apiFetch<{ conversations: ConversationItem[] }>(
        '/api/ai/conversations'
      );
      setConversations(res.conversations);
      if (res.conversations.length > 0 && !activeConv) {
        setActiveConv(res.conversations[0]);
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const sendMessage = async (textOverride?: string) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || sending) return;
    setSending(true);
    if (!textOverride) setInput('');
    try {
      const res = await apiFetch<{ conversation: ConversationItem; demoMode: boolean }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: msg,
          conversationId: activeConv?._id,
        }),
      });
      setActiveConv(res.conversation);
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === res.conversation._id);
        return exists
          ? prev.map((c) => (c._id === res.conversation._id ? res.conversation : c))
          : [res.conversation, ...prev];
      });
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSending(false);
    }
  };

  const deleteConv = async (id: string) => {
    await apiFetch(`/api/ai/conversations/${id}`, { method: 'DELETE' });
    setConversations((prev) => prev.filter((c) => c._id !== id));
    if (activeConv?._id === id) setActiveConv(null);
  };

  const quickPrompts = [
    'Recommend verified electricians or plumbers near me',
    'Summarize today’s verified NUKKAD neighbourhood news',
    'What upcoming activities or events can I join this week?',
    'Translate: "Paani ki tanki kal subah 9 baje saaf hogi" to English',
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">MITRA AI — Neighbourhood Assistant</h1>
          <p className="text-sm text-[#858585]">
            Smart local search, NUKKAD summaries, translation, and scam guidance grounded in {user.neighbourhood}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveConv(null)}
          className="px-3.5 py-2 rounded-lg border border-[#EDE4DD] bg-white hover:border-[#F15A24] text-xs font-semibold"
        >
          New Conversation
        </button>
      </div>

      <div className="rounded-xl border border-[#F15A24]/40 bg-[#FFF0E8] px-4 py-3 text-xs text-[#252525]">
        <strong>Demo Mode · Local Rule-Based Assistant:</strong> MITRA searches your locally stored IndexedDB posts, services, businesses, events, and NUKKAD alerts with zero external AI API keys required.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Conversation History */}
        <div className="lg:col-span-4 rounded-xl border border-[#EDE4DD] bg-white p-4 space-y-2 h-fit">
          <p className="text-xs font-semibold text-[#858585] px-1">Saved Conversations</p>
          {conversations.length === 0 ? (
            <p className="text-xs text-[#858585] p-2">Start a chat to save history locally in IndexedDB.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c._id}
                onClick={() => setActiveConv(c)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg cursor-pointer text-xs ${
                  activeConv?._id === c._id ? 'bg-[#FFF0E8] text-[#F15A24] font-semibold' : 'hover:bg-[#FFFAF7]'
                }`}
              >
                <span className="truncate">{c.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConv(c._id);
                  }}
                  className="text-[#858585] hover:text-red-600 shrink-0"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Chat Viewport */}
        <div className="lg:col-span-8 rounded-xl border border-[#EDE4DD] bg-white flex flex-col min-h-[500px]">
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[520px]">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="py-8 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#FFF0E8] text-[#F15A24] flex items-center justify-center">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg text-[#252525]">Namaste {user.fullName}!</h2>
                  <p className="text-sm text-[#858585] mt-1">
                    Ask MITRA about local services, upcoming neighbourhood meetups, verified news, or translations.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {quickPrompts.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => sendMessage(qp)}
                      className="text-left p-3 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] text-xs font-medium text-[#252525]"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeConv.messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-[#F15A24] text-white'
                        : 'bg-[#FFFAF7] border border-[#EDE4DD] text-[#252525]'
                    }`}
                  >
                    {m.demoMode && (
                      <p className="text-[11px] font-semibold text-[#F15A24] mb-1">Demo Mode Preview</p>
                    )}
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="text-xs text-[#858585] px-2">MITRA is checking neighbourhood records...</div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-[#EDE4DD] flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask MITRA anything about your neighbourhood..."
              className="flex-1 px-4 py-2.5 rounded-lg border border-[#EDE4DD] text-sm focus:outline-none focus:border-[#F15A24]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
