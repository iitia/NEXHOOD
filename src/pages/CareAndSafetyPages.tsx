import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  HeartHandshake,
  Lock,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { EmptyState, SkeletonCard, useToast } from '../components/ToastContext';
import type { User } from '../types';

interface HelpItem {
  _id: string;
  requesterId: { _id: string; fullName: string; verificationStatus: string };
  type: string;
  title: string;
  description: string;
  urgency: string;
  contactInfo: string;
  contactMasked: boolean;
  status: 'Open' | 'In Progress' | 'Fulfilled';
  helpers: Array<{ userId?: { fullName: string }; note: string }>;
  createdAt: string;
}

const HELP_TYPES = ['All', 'Blood Donation', 'Medical Assistance', 'Volunteer', 'Food & Essentials', 'Senior Support'];

export function HelpPage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<HelpItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('All');
  const [showCreate, setShowCreate] = useState(false);

  const [helpType, setHelpType] = useState('Blood Donation');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState('High');
  const [contactInfo, setContactInfo] = useState('');
  const [restrictContactToVerified, setRestrictContactToVerified] = useState(true);

  const [offerId, setOfferId] = useState<string | null>(null);
  const [offerNote, setOfferNote] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    try {
      const q = typeFilter !== 'All' ? `?type=${encodeURIComponent(typeFilter)}` : '';
      const res = await apiFetch<{ helpRequests: HelpItem[] }>(`/api/help-requests${q}`);
      setRequests(res.helpRequests);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [typeFilter]);

  const createHelp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/help-requests', {
        method: 'POST',
        body: JSON.stringify({
          type: helpType,
          title,
          description,
          urgency,
          contactInfo,
          restrictContactToVerified,
        }),
      });
      showToast('Community help request posted!', 'success');
      setShowCreate(false);
      setTitle('');
      setDescription('');
      setContactInfo('');
      loadRequests();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const offerHelp = async (id: string) => {
    try {
      await apiFetch(`/api/help-requests/${id}/offer`, {
        method: 'POST',
        body: JSON.stringify({ note: offerNote }),
      });
      showToast('Thank you! Your offer to help has been sent.', 'success');
      setOfferId(null);
      setOfferNote('');
      loadRequests();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const updateStatus = async (id: string, status: HelpItem['status']) => {
    try {
      await apiFetch(`/api/help-requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadRequests();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Community Help</h1>
          <p className="text-sm text-[#858585]">
            Blood donations, medical assistance, senior support, and essential aid with verified contact protection.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Request Help
        </button>
      </div>

      {showCreate && (
        <form onSubmit={createHelp} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">Post a Community Help Request</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <select
              value={helpType}
              onChange={(e) => setHelpType(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {HELP_TYPES.filter((t) => t !== 'All').map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              <option value="Normal">Normal Priority</option>
              <option value="High">High Priority</option>
              <option value="Critical">Critical / Urgent</option>
            </select>
          </div>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Clear headline (e.g. O+ blood donor needed at Manipal Hospital)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Specific details, timing, and hospital/block info"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <input
            type="text"
            required
            value={contactInfo}
            onChange={(e) => setContactInfo(e.target.value)}
            placeholder="Protected contact details (phone / flat)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <label className="flex items-center gap-2 text-xs text-[#252525]">
            <input
              type="checkbox"
              checked={restrictContactToVerified}
              onChange={(e) => setRestrictContactToVerified(e.target.checked)}
              className="accent-[#F15A24]"
            />
            Show contact details only to Verified Residents & Administrators
          </label>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Publish Request
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg border border-[#EDE4DD] text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg w-fit">
        {HELP_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              typeFilter === t ? 'bg-white text-[#F15A24] font-semibold shadow-sm' : 'text-[#252525]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : requests.length === 0 ? (
        <EmptyState icon={HeartHandshake} title="No active help requests" description="Neighbours can post blood, medical, or volunteer needs here." />
      ) : (
        <div className="space-y-4">
          {requests.map((hr) => {
            const isOwner = Boolean(
              user && (hr.requesterId?._id === user._id || user.role === 'Platform Administrator')
            );
            return (
              <div key={hr._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#F15A24]">
                      {hr.type} · Urgency: {hr.urgency} · Status: {hr.status}
                    </p>
                    <h3 className="font-display font-bold text-lg text-[#252525] mt-1">{hr.title}</h3>
                    <p className="text-xs text-[#858585]">Posted by {hr.requesterId?.fullName}</p>
                  </div>
                </div>

                <p className="text-sm text-[#858585] leading-relaxed">{hr.description}</p>

                <div className="rounded-lg bg-[#FFFAF7] border border-[#EDE4DD] px-4 py-2.5 text-xs flex items-center gap-2">
                  {hr.contactMasked ? (
                    <Lock className="w-4 h-4 text-[#F15A24] shrink-0" />
                  ) : (
                    <Phone className="w-4 h-4 text-[#F15A24] shrink-0" />
                  )}
                  <span className={hr.contactMasked ? 'text-[#858585]' : 'font-semibold text-[#252525]'}>
                    {hr.contactInfo}
                  </span>
                </div>

                {hr.helpers.length > 0 && (
                  <div className="text-xs text-[#858585]">
                    Neighbours assisting:{' '}
                    {hr.helpers.map((h, i) => (
                      <span key={i} className="text-[#252525] font-medium">
                        {h.userId?.fullName || 'Resident'} ({h.note}){i < hr.helpers.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-[#EDE4DD] flex flex-wrap items-center justify-between gap-2">
                  {hr.status !== 'Fulfilled' && !isOwner && (
                    <button
                      type="button"
                      onClick={() => setOfferId(offerId === hr._id ? null : hr._id)}
                      className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                    >
                      Offer Help
                    </button>
                  )}
                  {isOwner && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#858585]">Update status:</span>
                      <select
                        value={hr.status}
                        onChange={(e) => updateStatus(hr._id, e.target.value as HelpItem['status'])}
                        className="px-2.5 py-1.5 rounded-lg border border-[#EDE4DD] text-xs"
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Fulfilled">Fulfilled</option>
                      </select>
                    </div>
                  )}
                </div>

                {offerId === hr._id && (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={offerNote}
                      onChange={(e) => setOfferNote(e.target.value)}
                      placeholder="How can you help? (e.g. Can drive over in 15 mins)"
                      className="flex-1 px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => offerHelp(hr._id)}
                      className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                    >
                      Send Offer
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface EmergencyContactItem {
  _id: string;
  name: string;
  relation: string;
  phone: string;
}

export function EmergencyPage() {
  const { showToast } = useToast();
  const [helplines, setHelplines] = useState<Array<{ label: string; number: string; category: string }>>([]);
  const [contacts, setContacts] = useState<EmergencyContactItem[]>([]);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [phone, setPhone] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [consentShare, setConsentShare] = useState(false);

  const loadEmergency = async () => {
    try {
      const res = await apiFetch<{
        verifiedHelplines: Array<{ label: string; number: string; category: string }>;
        personalContacts: EmergencyContactItem[];
      }>('/api/emergency');
      setHelplines(res.verifiedHelplines);
      setContacts(res.personalContacts);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    loadEmergency();
  }, []);

  const addContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/emergency/contacts', {
        method: 'POST',
        body: JSON.stringify({ name, relation, phone }),
      });
      setName('');
      setRelation('');
      setPhone('');
      showToast('Personal emergency contact saved', 'success');
      loadEmergency();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteContact = async (id: string) => {
    await apiFetch(`/api/emergency/contacts/${id}`, { method: 'DELETE' });
    setContacts((prev) => prev.filter((c) => c._id !== id));
    showToast('Contact removed', 'info');
  };

  const captureLocationWithConsent = () => {
    if (!consentShare) {
      showToast('Please check the explicit location consent box first.', 'error');
      return;
    }
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast('Current coordinates captured for copying to your trusted contacts.', 'success');
      },
      () => showToast('Location permission declined or unavailable.', 'error')
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#252525]">Emergency Center</h1>
        <p className="text-sm text-[#858585]">
          Verified official helplines, saved personal emergency contacts, and consent-based location sharing.
        </p>
      </div>

      {/* Explicit Reality Notice */}
      <div className="rounded-xl border border-[#F15A24]/40 bg-[#FFF0E8] p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#F15A24] shrink-0 mt-0.5" />
        <p className="text-xs text-[#252525] leading-relaxed">
          <strong>Important Safety Notice:</strong> In an active life-safety emergency, call official emergency services directly using the verified phone numbers below (e.g., <strong>112</strong>, <strong>100</strong>, <strong>108</strong>, <strong>101</strong>). NEXHOOD is a neighbourhood coordination tool and does not automatically dispatch police, ambulance, or fire departments.
        </p>
      </div>

      {/* Verified Helplines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {helplines.map((h) => (
          <div key={h.number} className="rounded-xl border border-[#EDE4DD] bg-white p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#F15A24]">{h.category}</p>
              <p className="font-semibold text-sm text-[#252525] mt-0.5">{h.label}</p>
            </div>
            <a
              href={`tel:${h.number}`}
              className="px-3.5 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white font-mono text-sm font-bold tabular-nums shrink-0"
            >
              {h.number}
            </a>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saved Personal Contacts */}
        <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#F15A24]" />
            <h2 className="font-display font-bold text-lg text-[#252525]">Your Saved Emergency Contacts</h2>
          </div>

          <form onSubmit={addContact} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
              className="px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs"
            />
            <input
              type="text"
              required
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              placeholder="Relation (e.g. Spouse)"
              className="px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs"
            />
            <div className="flex gap-2">
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs"
              />
              <button type="submit" className="px-3 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold">
                Save
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#EDE4DD]">
            {contacts.length === 0 ? (
              <p className="text-xs text-[#858585] py-4">No personal emergency contacts saved yet.</p>
            ) : (
              contacts.map((c) => (
                <div key={c._id} className="py-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#252525]">{c.name}</p>
                    <p className="text-[#858585]">
                      {c.relation} · <span className="font-mono">{c.phone}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={`tel:${c.phone}`} className="px-2.5 py-1 rounded bg-[#FFF0E8] text-[#F15A24] font-semibold">
                      Call
                    </a>
                    <button type="button" onClick={() => deleteContact(c._id)} className="p-1 text-[#858585] hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Consent-Based Location Sharing */}
        <div className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#F15A24]" />
            <h2 className="font-display font-bold text-lg text-[#252525]">Location Sharing (Consent Required)</h2>
          </div>
          <p className="text-xs text-[#858585] leading-relaxed">
            Generate your live GPS coordinates locally so you can share them directly with your saved family contacts via phone or SMS. Location is never broadcast without your explicit consent.
          </p>
          <label className="flex items-start gap-2 text-xs text-[#252525]">
            <input
              type="checkbox"
              checked={consentShare}
              onChange={(e) => setConsentShare(e.target.checked)}
              className="accent-[#F15A24] mt-0.5"
            />
            I consent to reading my browser location to generate a shareable coordinate link for my emergency contacts.
          </label>
          <button
            type="button"
            onClick={captureLocationWithConsent}
            className="px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-xs font-semibold"
          >
            Get My Current Coordinates
          </button>
          {coords && (
            <div className="rounded-lg bg-[#FFFAF7] border border-[#EDE4DD] p-3 text-xs space-y-1">
              <p className="font-mono font-semibold text-[#252525] tabular-nums">
                Lat: {coords.lat.toFixed(6)}, Lng: {coords.lng.toFixed(6)}
              </p>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`My current location: https://maps.google.com/?q=${coords.lat},${coords.lng}`);
                  showToast('Location link copied to clipboard', 'success');
                }}
                className="text-[#F15A24] font-semibold hover:underline"
              >
                Copy shareable map link
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
