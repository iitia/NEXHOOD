import React, { useEffect, useState } from 'react';
import { Building2, Lock, Plus, ShieldCheck, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SkeletonCard, useToast } from '../components/ToastContext';
import type { User } from '../types';

interface SocietySummary {
  _id: string;
  name: string;
  neighbourhood: string;
  city: string;
  address: string;
  description: string;
  isPrivate: boolean;
  memberCount: number;
  myMembership: { status: 'pending' | 'approved' | 'rejected'; roleInSociety: string } | null;
}

interface SocietyDetail {
  society: {
    _id: string;
    name: string;
    neighbourhood: string;
    city: string;
    address?: string;
    description: string;
    rules?: string[];
    maintenanceSchedule?: string;
    isPrivate: boolean;
    memberCount: number;
    adminIds?: string[];
  };
  restricted: boolean;
  myMembership: { status: string; roleInSociety: string } | null;
  announcements: Array<{
    _id: string;
    title: string;
    content: string;
    type: string;
    createdAt: string;
    authorId?: { fullName: string };
  }>;
  members: Array<{
    _id: string;
    roleInSociety: string;
    status: string;
    flatNumber: string;
    userId: { _id: string; fullName: string; verificationStatus: string };
  }>;
  events: Array<{ _id: string; title: string; startAt: string; location: string }>;
}

export function SocietiesPage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [societies, setSocieties] = useState<SocietySummary[]>([]);
  const [selected, setSelected] = useState<SocietyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [rulesText, setRulesText] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);

  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postType, setPostType] = useState('Discussion');

  const loadList = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ societies: SocietySummary[] }>('/api/societies');
      setSocieties(res.societies);
      if (res.societies.length > 0 && !selected && user) {
        openSociety(res.societies[0]._id);
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const openSociety = async (id: string) => {
    try {
      const detail = await apiFetch<SocietyDetail>(`/api/societies/${id}`);
      setSelected(detail);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const createSociety = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rules = rulesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);
      const res = await apiFetch<{ society: SocietySummary }>('/api/societies', {
        method: 'POST',
        body: JSON.stringify({ name, address, description, rules, isPrivate }),
      });
      showToast(`Society "${res.society.name}" created!`, 'success');
      setShowCreate(false);
      setName('');
      setAddress('');
      setDescription('');
      setRulesText('');
      await loadList();
      await openSociety(res.society._id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const joinSociety = async (id: string) => {
    try {
      const res = await apiFetch<{ membership: { status: string } }>(`/api/societies/${id}/join`, {
        method: 'POST',
        body: JSON.stringify({ flatNumber: user?.flatNumber || '' }),
      });
      showToast(
        res.membership.status === 'approved'
          ? 'Joined society!'
          : 'Join request sent to society administrator.',
        'success'
      );
      await loadList();
      await openSociety(id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const postBoardItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await apiFetch(`/api/societies/${selected.society._id}/announcements`, {
        method: 'POST',
        body: JSON.stringify({ title: postTitle, content: postContent, type: postType }),
      });
      setPostTitle('');
      setPostContent('');
      showToast('Posted to society board', 'success');
      openSociety(selected.society._id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const updateMember = async (memberId: string, status: 'approved' | 'rejected') => {
    if (!selected) return;
    try {
      await apiFetch(`/api/societies/${selected.society._id}/members/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Member request ${status}`, 'success');
      openSociety(selected.society._id);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const canManage = Boolean(
    user &&
      selected &&
      (selected.myMembership?.roleInSociety === 'Admin' ||
        ['Society Administrator', 'Platform Administrator'].includes(user.role))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Society Communities</h1>
          <p className="text-sm text-[#858585]">
            Private gated boards, maintenance updates, rules, and verified member directories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Create Society
        </button>
      </div>

      {showCreate && (
        <form onSubmit={createSociety} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">Register Residential Society</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Society Name (e.g., Palm Meadows Enclave)"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street Address"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of blocks and shared amenities"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <textarea
            rows={2}
            value={rulesText}
            onChange={(e) => setRulesText(e.target.value)}
            placeholder="Society rules (one per line)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-medium text-[#252525]">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="accent-[#F15A24]"
            />
            Private society (requires admin approval to view member directory & internal notices)
          </label>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Save Society
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg border border-[#EDE4DD] text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <SkeletonCard lines={5} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Society Selector List */}
          <div className="lg:col-span-4 space-y-3">
            {societies.map((s) => (
              <div
                key={s._id}
                onClick={() => openSociety(s._id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && openSociety(s._id)}
                className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                  selected?.society._id === s._id
                    ? 'border-[#F15A24] bg-[#FFF0E8]/50'
                    : 'border-[#EDE4DD] bg-white hover:border-[#F15A24]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-[#252525]">{s.name}</p>
                    <p className="text-xs text-[#858585] mt-0.5">
                      {s.neighbourhood} · <span className="tabular-nums">{s.memberCount} members</span>
                    </p>
                  </div>
                  {s.isPrivate && <Lock className="w-3.5 h-3.5 text-[#858585] shrink-0 mt-1" />}
                </div>
                {!s.myMembership ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      joinSociety(s._id);
                    }}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                  >
                    {s.isPrivate ? 'Request to Join' : 'Join Society'}
                  </button>
                ) : (
                  <p className="mt-2 text-xs font-semibold text-[#F15A24]">
                    Membership: {s.myMembership.status}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Society Workspace */}
          <div className="lg:col-span-8">
            {selected ? (
              <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EDE4DD] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#F15A24]" />
                      <h2 className="font-display font-bold text-xl text-[#252525]">{selected.society.name}</h2>
                    </div>
                    <p className="text-xs text-[#858585] mt-1">
                      {selected.society.neighbourhood}, {selected.society.city} ·{' '}
                      {selected.society.isPrivate ? 'Private Member Portal' : 'Open Community'}
                    </p>
                  </div>
                </div>

                {selected.restricted ? (
                  <div className="rounded-xl bg-[#FFF0E8] p-6 text-center space-y-3">
                    <Lock className="w-8 h-8 text-[#F15A24] mx-auto" />
                    <h3 className="font-semibold text-base text-[#252525]">Private Society Directory & Notices</h3>
                    <p className="text-sm text-[#858585] max-w-md mx-auto">
                      This society restricts announcements, maintenance logs, and member directory details to approved residents.
                    </p>
                    {!selected.myMembership ? (
                      <button
                        type="button"
                        onClick={() => joinSociety(selected.society._id)}
                        className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold"
                      >
                        Request Access to Join
                      </button>
                    ) : (
                      <p className="text-xs font-semibold text-[#F15A24]">
                        Your join request status: {selected.myMembership.status}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Maintenance & Rules */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-lg bg-[#FFFAF7] border border-[#EDE4DD] p-4">
                        <p className="text-xs font-semibold text-[#F15A24]">Maintenance Schedule</p>
                        <p className="text-xs text-[#252525] mt-1.5 leading-relaxed">
                          {selected.society.maintenanceSchedule}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#FFFAF7] border border-[#EDE4DD] p-4">
                        <p className="text-xs font-semibold text-[#F15A24]">Society Guidelines</p>
                        <ul className="mt-1.5 space-y-1 text-xs text-[#252525] list-disc list-inside">
                          {(selected.society.rules || []).map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Board Composer */}
                    <form onSubmit={postBoardItem} className="space-y-3 pt-2 border-t border-[#EDE4DD]">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-sm text-[#252525]">Post to Society Board</h3>
                        <select
                          value={postType}
                          onChange={(e) => setPostType(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#EDE4DD] text-xs"
                        >
                          <option value="Discussion">Discussion</option>
                          {canManage && <option value="Announcement">Announcement</option>}
                          {canManage && <option value="Maintenance">Maintenance</option>}
                        </select>
                      </div>
                      <input
                        type="text"
                        required
                        value={postTitle}
                        onChange={(e) => setPostTitle(e.target.value)}
                        placeholder="Notice or discussion title"
                        className="w-full px-3 py-2 rounded-lg border border-[#EDE4DD] text-sm"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          required
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          placeholder="Details for society residents..."
                          className="flex-1 px-3 py-2 rounded-lg border border-[#EDE4DD] text-sm"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                        >
                          Post
                        </button>
                      </div>
                    </form>

                    {/* Announcements & Discussions */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-sm text-[#252525]">Notices & Discussion Board</h3>
                      {selected.announcements.map((a) => (
                        <div key={a._id} className="rounded-lg border border-[#EDE4DD] p-4">
                          <div className="flex items-center justify-between text-xs text-[#858585]">
                            <span className="font-semibold text-[#F15A24]">{a.type}</span>
                            <span className="tabular-nums">{new Date(a.createdAt).toLocaleDateString()}</span>
                          </div>
                          <p className="font-semibold text-sm text-[#252525] mt-1">{a.title}</p>
                          <p className="text-xs text-[#858585] mt-1">{a.content}</p>
                        </div>
                      ))}
                    </div>

                    {/* Member Directory */}
                    <div className="pt-2 border-t border-[#EDE4DD]">
                      <div className="flex items-center gap-2 mb-3">
                        <Users className="w-4 h-4 text-[#F15A24]" />
                        <h3 className="font-semibold text-sm text-[#252525]">Member Directory</h3>
                      </div>
                      <div className="divide-y divide-[#EDE4DD]">
                        {selected.members.map((m) => (
                          <div key={m._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <span className="font-semibold text-[#252525]">{m.userId?.fullName}</span>
                              <span className="text-[#858585]">
                                {' '}
                                · {m.roleInSociety} · {m.flatNumber || 'Flat N/A'} ·{' '}
                                {m.userId?.verificationStatus === 'verified' ? (
                                  <span className="text-emerald-700 inline-flex items-center gap-0.5">
                                    <ShieldCheck className="w-3 h-3" /> Verified
                                  </span>
                                ) : (
                                  m.status
                                )}
                              </span>
                            </div>
                            {canManage && m.status === 'pending' && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateMember(m._id, 'approved')}
                                  className="px-2.5 py-1 rounded bg-[#F15A24] text-white font-semibold"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateMember(m._id, 'rejected')}
                                  className="px-2.5 py-1 rounded border border-[#EDE4DD]"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
