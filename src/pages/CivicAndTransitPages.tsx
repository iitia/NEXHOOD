import React, { useEffect, useState } from 'react';
import {
  Car,
  CheckCircle2,
  FileWarning,
  ImagePlus,
  PawPrint,
  Plus,
  Search,
  Vote,
} from 'lucide-react';
import { apiFetch, uploadImageFile } from '../lib/api';
import { EmptyState, SkeletonCard, useToast } from '../components/ToastContext';
import type { User } from '../types';

// ---------------- COMMUNITY POLLS ----------------
interface PollItem {
  _id: string;
  question: string;
  options: Array<{ id: string; label: string; votesCount: number }>;
  closesAt: string;
  totalVotes: number;
  myVoteOptionId: string | null;
  isExpired: boolean;
  creatorId?: { fullName: string };
}

export function PollsPage() {
  const { showToast } = useToast();
  const [polls, setPolls] = useState<PollItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [question, setQuestion] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [closesAt, setClosesAt] = useState('');

  const loadPolls = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ polls: PollItem[] }>('/api/polls');
      setPolls(res.polls);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolls();
  }, []);

  const createPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = optionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await apiFetch('/api/polls', {
        method: 'POST',
        body: JSON.stringify({ question, options, closesAt: closesAt || undefined }),
      });
      showToast('Poll created!', 'success');
      setShowCreate(false);
      setQuestion('');
      setOptionsText('');
      loadPolls();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const castVote = async (pollId: string, optionId: string) => {
    try {
      await apiFetch(`/api/polls/${pollId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId }),
      });
      showToast('Vote recorded!', 'success');
      loadPolls();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Community Polls</h1>
          <p className="text-sm text-[#858585]">One vote per resident, enforced persistently in local IndexedDB.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Poll
        </button>
      </div>

      {showCreate && (
        <form onSubmit={createPoll} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <input
            type="text"
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Poll question..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <textarea
            rows={3}
            required
            value={optionsText}
            onChange={(e) => setOptionsText(e.target.value)}
            placeholder="Options (one per line, at least 2)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs text-[#858585]">
              Closing Date:{' '}
              <input
                type="date"
                value={closesAt}
                onChange={(e) => setClosesAt(e.target.value)}
                className="ml-1 px-2.5 py-1.5 rounded border border-[#EDE4DD] text-[#252525]"
              />
            </label>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Publish Poll
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <SkeletonCard lines={4} />
      ) : polls.length === 0 ? (
        <EmptyState icon={Vote} title="No community polls yet" description="Create a poll to gather resident consensus." />
      ) : (
        <div className="space-y-4">
          {polls.map((poll) => {
            const locked = Boolean(poll.myVoteOptionId) || poll.isExpired;
            return (
              <div key={poll._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
                <div>
                  <p className="text-xs text-[#858585] tabular-nums">
                    By {poll.creatorId?.fullName || 'Resident'} · Closes {new Date(poll.closesAt).toLocaleDateString()} ·{' '}
                    {poll.totalVotes} votes
                  </p>
                  <h3 className="font-display font-bold text-lg text-[#252525] mt-1">{poll.question}</h3>
                </div>

                <div className="space-y-2.5">
                  {poll.options.map((opt) => {
                    const pct = poll.totalVotes > 0 ? Math.round((opt.votesCount / poll.totalVotes) * 100) : 0;
                    const chosen = poll.myVoteOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={locked}
                        onClick={() => castVote(poll._id, opt.id)}
                        className={`w-full text-left rounded-lg border p-3 transition-colors relative overflow-hidden ${
                          chosen
                            ? 'border-[#F15A24] bg-[#FFF0E8]/40'
                            : 'border-[#EDE4DD] hover:border-[#F15A24] disabled:hover:border-[#EDE4DD]'
                        }`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-[#FFF0E8] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                          aria-hidden="true"
                        />
                        <div className="relative flex items-center justify-between gap-3 text-xs font-medium">
                          <span className="text-[#252525] flex items-center gap-1.5">
                            {chosen && <CheckCircle2 className="w-3.5 h-3.5 text-[#F15A24]" />}
                            {opt.label}
                          </span>
                          <span className="font-mono font-semibold text-[#252525] tabular-nums">
                            {pct}% ({opt.votesCount})
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------- COMPLAINT TRACKER ----------------
interface ComplaintItem {
  _id: string;
  trackingCode: string;
  category: string;
  title: string;
  description: string;
  imageUrl?: string;
  status: string;
  createdAt: string;
  authorId?: { fullName: string; flatNumber?: string };
  history: Array<{ _id: string; status: string; note: string; createdAt: string; updatedBy?: { fullName: string; role: string } }>;
}

const COMPLAINT_STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];
const COMPLAINT_CATS = ['Water & Plumbing', 'Electricity', 'Streetlight & Roads', 'Sanitation & Waste', 'Security & Gate', 'Parking', 'Noise', 'Other'];

export function ComplaintsPage({ user }: { user: User }) {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const [category, setCategory] = useState(COMPLAINT_CATS[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const isAdmin = ['Society Administrator', 'Platform Administrator'].includes(user.role);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ complaints: ComplaintItem[] }>('/api/complaints');
      setComplaints(res.complaints);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      setImageUrl(url);
      showToast('Attachment uploaded', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const submitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ complaint: { trackingCode: string } }>('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({ category, title, description, imageUrl }),
      });
      showToast(`Complaint logged! Tracking ID: ${res.complaint.trackingCode}`, 'success');
      setShowNew(false);
      setTitle('');
      setDescription('');
      setImageUrl('');
      loadComplaints();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await apiFetch(`/api/complaints/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note: adminNotes[id] || `Updated to ${status}` }),
      });
      showToast('Complaint status updated', 'success');
      loadComplaints();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Complaint Tracker</h1>
          <p className="text-sm text-[#858585]">
            Log civic and society maintenance tickets with live status timelines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Log Complaint
        </button>
      </div>

      {showNew && (
        <form onSubmit={submitComplaint} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {COMPLAINT_CATS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short issue summary"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe exact block, pole number, or problem details..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs font-medium cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#F15A24]" />
              {imageUrl ? 'Photo Attached' : 'Attach Photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="hidden" />
            </label>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Submit Ticket
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <SkeletonCard lines={4} />
      ) : complaints.length === 0 ? (
        <EmptyState icon={FileWarning} title="No complaints logged" description="Log a maintenance or civic issue to track its resolution." />
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#F15A24] tabular-nums">
                    {c.trackingCode} · {c.category}
                  </p>
                  <h3 className="font-display font-bold text-lg text-[#252525] mt-1">{c.title}</h3>
                  <p className="text-xs text-[#858585]">
                    Submitted by {c.authorId?.fullName} · {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-[#FFF0E8] text-[#F15A24]">
                  {c.status}
                </span>
              </div>

              <p className="text-sm text-[#858585]">{c.description}</p>

              {c.imageUrl && (
                <img src={c.imageUrl} alt="Complaint evidence" referrerPolicy="no-referrer" className="max-h-48 rounded-lg border border-[#EDE4DD]" />
              )}

              <div className="pt-3 border-t border-[#EDE4DD] space-y-2">
                <p className="text-xs font-semibold text-[#252525]">Status History</p>
                {c.history.map((h) => (
                  <div key={h._id} className="text-xs text-[#858585] flex flex-wrap gap-2">
                    <span className="font-semibold text-[#252525]">{h.status}</span>
                    <span>· {h.note}</span>
                    <span className="tabular-nums">({new Date(h.createdAt).toLocaleString()})</span>
                  </div>
                ))}
              </div>

              {isAdmin && (
                <div className="pt-3 border-t border-[#EDE4DD] flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={adminNotes[c._id] || ''}
                    onChange={(e) => setAdminNotes((prev) => ({ ...prev, [c._id]: e.target.value }))}
                    placeholder="Administrator resolution note..."
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-[#EDE4DD] text-xs"
                  />
                  {COMPLAINT_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateStatus(c._id, st)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                        c.status === st ? 'bg-[#F15A24] text-white border-[#F15A24]' : 'border-[#EDE4DD] hover:border-[#F15A24]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- CARPOOL ----------------
interface RideItem {
  _id: string;
  origin: string;
  destination: string;
  departureAt: string;
  seatsTotal: number;
  seatsAvailable: number;
  vehicleInfo: string;
  fareShare: string;
  driverId: { _id: string; fullName: string; verificationStatus: string; phone: string };
  myRequest: { _id: string; status: string; seatsRequested: number } | null;
  requests: Array<{
    _id: string;
    seatsRequested: number;
    message: string;
    status: string;
    passengerId: { fullName: string; verificationStatus: string };
  }>;
}

export function CarpoolPage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [rides, setRides] = useState<RideItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showPublish, setShowPublish] = useState(false);

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureAt, setDepartureAt] = useState('');
  const [seatsTotal, setSeatsTotal] = useState(3);
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [fareShare, setFareShare] = useState('₹75 fuel share');

  const loadRides = async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ rides: RideItem[] }>(`/api/carpool${q}`);
      setRides(res.rides);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRides();
  }, []);

  const publishRide = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/carpool', {
        method: 'POST',
        body: JSON.stringify({ origin, destination, departureAt, seatsTotal, vehicleInfo, fareShare }),
      });
      showToast('Ride published!', 'success');
      setShowPublish(false);
      setOrigin('');
      setDestination('');
      loadRides();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const requestSeat = async (rideId: string) => {
    try {
      await apiFetch(`/api/carpool/${rideId}/request`, {
        method: 'POST',
        body: JSON.stringify({ seatsRequested: 1, message: 'Joining from society gate.' }),
      });
      showToast('Seat request sent to driver!', 'success');
      loadRides();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleRequestDecision = async (rideId: string, reqId: string, status: 'Approved' | 'Declined') => {
    try {
      await apiFetch(`/api/carpool/${rideId}/requests/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Request ${status.toLowerCase()}`, 'success');
      loadRides();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Neighbourhood Carpool</h1>
          <p className="text-sm text-[#858585]">
            Share daily tech-park or airport rides. Driver phone numbers remain hidden until seat approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPublish((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Publish Ride
        </button>
      </div>

      {showPublish && (
        <form onSubmit={publishRide} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Starting Location"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Destination"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="datetime-local"
              required
              value={departureAt}
              onChange={(e) => setDepartureAt(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="number"
              min={1}
              max={6}
              value={seatsTotal}
              onChange={(e) => setSeatsTotal(Number(e.target.value))}
              placeholder="Available seats"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              value={vehicleInfo}
              onChange={(e) => setVehicleInfo(e.target.value)}
              placeholder="Vehicle (e.g. Silver Honda City)"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              value={fareShare}
              onChange={(e) => setFareShare(e.target.value)}
              placeholder="Fuel share"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
            Publish Carpool
          </button>
        </form>
      )}

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#858585] absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadRides()}
            placeholder="Search destination or pickup point..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
          />
        </div>
        <button type="button" onClick={loadRides} className="px-4 py-2 rounded-lg bg-[#FFF0E8] text-[#F15A24] text-sm font-semibold">
          Search
        </button>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : rides.length === 0 ? (
        <EmptyState icon={Car} title="No active rides found" description="Publish your daily commute to split fuel with neighbours." />
      ) : (
        <div className="space-y-4">
          {rides.map((ride) => {
            const isDriver = Boolean(user && ride.driverId?._id === user._id);
            return (
              <div key={ride._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#F15A24] tabular-nums">
                      {new Date(ride.departureAt).toLocaleString()} · {ride.seatsAvailable} seat(s) left
                    </p>
                    <h3 className="font-display font-bold text-lg text-[#252525] mt-1">
                      {ride.origin} → {ride.destination}
                    </h3>
                    <p className="text-xs text-[#858585]">
                      Driver: {ride.driverId?.fullName} · {ride.vehicleInfo} · {ride.fareShare}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#252525] bg-[#FFFAF7] border border-[#EDE4DD] rounded-lg px-3 py-2">
                  Driver Contact: <span className="font-medium">{ride.driverId?.phone}</span>
                </p>

                {!isDriver && (
                  <div>
                    {ride.myRequest ? (
                      <span className="text-xs font-semibold text-[#F15A24]">
                        Seat Request Status: {ride.myRequest.status}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={ride.seatsAvailable < 1}
                        onClick={() => requestSeat(ride._id)}
                        className="px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] disabled:opacity-50 text-white text-xs font-semibold"
                      >
                        Request a Seat
                      </button>
                    )}
                  </div>
                )}

                {isDriver && ride.requests.length > 0 && (
                  <div className="pt-3 border-t border-[#EDE4DD] space-y-2">
                    <p className="text-xs font-semibold text-[#252525]">Passenger Requests</p>
                    {ride.requests.map((rr) => (
                      <div key={rr._id} className="flex items-center justify-between gap-3 text-xs bg-[#FFFAF7] p-2.5 rounded-lg border border-[#EDE4DD]">
                        <span>
                          <strong>{rr.passengerId?.fullName}</strong> · {rr.seatsRequested} seat(s) · {rr.status}
                        </span>
                        {rr.status === 'Pending' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleRequestDecision(ride._id, rr._id, 'Approved')}
                              className="px-2.5 py-1 rounded bg-[#F15A24] text-white font-semibold"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRequestDecision(ride._id, rr._id, 'Declined')}
                              className="px-2.5 py-1 rounded border border-[#EDE4DD]"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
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

// ---------------- PET COMMUNITY ----------------
interface PetItem {
  _id: string;
  ownerId: { _id: string; fullName: string };
  name: string;
  species: string;
  breed: string;
  age: string;
  postType: string;
  description: string;
  imageUrl: string;
  status: string;
}

const PET_TYPES = ['All', 'Profile', 'Lost', 'Found', 'Adoption', 'Meetup'];

export function PetsPage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [pets, setPets] = useState<PetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Dog');
  const [breed, setBreed] = useState('');
  const [age, setAge] = useState('');
  const [postType, setPostType] = useState('Profile');
  const [description, setDescription] = useState('');

  const loadPets = async () => {
    setLoading(true);
    try {
      const q = filter !== 'All' ? `?postType=${encodeURIComponent(filter)}` : '';
      const res = await apiFetch<{ pets: PetItem[] }>(`/api/pets${q}`);
      setPets(res.pets);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPets();
  }, [filter]);

  const addPet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/pets', {
        method: 'POST',
        body: JSON.stringify({ name, species, breed, age, postType, description }),
      });
      showToast('Pet entry posted!', 'success');
      setShowAdd(false);
      setName('');
      setDescription('');
      loadPets();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleResolved = async (id: string) => {
    try {
      await apiFetch(`/api/pets/${id}/resolve`, { method: 'PATCH' });
      loadPets();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Pet Community</h1>
          <p className="text-sm text-[#858585]">
            Pet profiles, lost & found alerts, adoptions, and evening socialization meetups.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Post Pet Entry
        </button>
      </div>

      {showAdd && (
        <form onSubmit={addPet} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pet Name"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <select
              value={species}
              onChange={(e) => setSpecies(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              <option value="Dog">Dog</option>
              <option value="Cat">Cat</option>
              <option value="Bird">Bird</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={postType}
              onChange={(e) => setPostType(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {PET_TYPES.filter((t) => t !== 'All').map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              placeholder="Breed"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Age"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share details, temperament, or last seen spot..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
            Publish Pet Post
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg w-fit">
        {PET_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              filter === t ? 'bg-white text-[#F15A24] font-semibold shadow-sm' : 'text-[#252525]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : pets.length === 0 ? (
        <EmptyState icon={PawPrint} title="No pet posts here yet" description="Introduce your furry neighbour or post a lost & found alert." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pets.map((pet) => (
            <div key={pet._id} className="rounded-xl border border-[#EDE4DD] bg-white overflow-hidden">
              <img src={pet.imageUrl} alt={pet.name} referrerPolicy="no-referrer" className="w-full h-44 object-cover" />
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F15A24]">{pet.postType} · {pet.species}</span>
                  <span className="text-[#858585]">{pet.status}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-[#252525]">{pet.name}</h3>
                <p className="text-xs text-[#858585]">{[pet.breed, pet.age].filter(Boolean).join(' · ')}</p>
                <p className="text-sm text-[#858585] leading-relaxed">{pet.description}</p>
                <div className="pt-3 border-t border-[#EDE4DD] flex items-center justify-between text-xs">
                  <span className="text-[#858585]">Parent: {pet.ownerId?.fullName}</span>
                  {user && pet.ownerId?._id === user._id && (
                    <button
                      type="button"
                      onClick={() => toggleResolved(pet._id)}
                      className="text-[#F15A24] font-semibold hover:underline"
                    >
                      {pet.status === 'Active' ? 'Mark Resolved' : 'Reopen'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
