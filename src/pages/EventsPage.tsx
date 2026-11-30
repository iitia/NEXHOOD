import React, { useEffect, useState } from 'react';
import { BellRing, Calendar, MapPin, Plus, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { EmptyState, SkeletonCard, useToast } from '../components/ToastContext';

interface EventItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  startAt: string;
  maxParticipants: number;
  participantsCount: number;
  joinedByMe: boolean;
  myReminderEnabled: boolean;
  organizerId?: { fullName: string };
  participants: Array<{ _id: string; fullName: string }>;
}

const EVENT_CATS = ['All', 'Sports', 'Meetup', 'Workshop', 'Cultural', 'Cleanliness Drive', 'Society Event'];

export function EventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [evCat, setEvCat] = useState('Meetup');
  const [location, setLocation] = useState('');
  const [startAt, setStartAt] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(40);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const q = category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
      const res = await apiFetch<{ events: EventItem[] }>(`/api/events${q}`);
      setEvents(res.events);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [category]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/events', {
        method: 'POST',
        body: JSON.stringify({ title, description, category: evCat, location, startAt, maxParticipants }),
      });
      showToast('Event published to Activity Hub!', 'success');
      setShowCreate(false);
      setTitle('');
      setDescription('');
      setLocation('');
      loadEvents();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleRsvp = async (id: string) => {
    try {
      const res = await apiFetch<{ joined: boolean; participantsCount: number }>(`/api/events/${id}/rsvp`, {
        method: 'POST',
      });
      showToast(res.joined ? 'RSVP confirmed!' : 'Left event', 'success');
      loadEvents();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleReminder = async (id: string) => {
    try {
      const res = await apiFetch<{ reminderEnabled: boolean }>(`/api/events/${id}/remind`, {
        method: 'POST',
      });
      setEvents((prev) =>
        prev.map((e) => (e._id === id ? { ...e, myReminderEnabled: res.reminderEnabled } : e))
      );
      showToast(res.reminderEnabled ? 'Reminder enabled' : 'Reminder muted', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Activity Hub</h1>
          <p className="text-sm text-[#858585]">
            Neighbourhood sports, workshops, community meetups, and cleanliness drives.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Host Activity
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">Create Neighbourhood Event</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event Title"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <select
              value={evCat}
              onChange={(e) => setEvCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {EVENT_CATS.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Venue / Courtyard Location"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="datetime-local"
              required
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What should neighbours bring or expect?"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#858585]">
              Max participants:{' '}
              <input
                type="number"
                min={2}
                max={500}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
                className="w-20 ml-1 px-2 py-1 rounded border border-[#EDE4DD] text-[#252525]"
              />
            </label>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
                Publish Event
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-lg border border-[#EDE4DD] text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg w-fit">
        {EVENT_CATS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              category === cat ? 'bg-white text-[#F15A24] font-semibold shadow-sm' : 'text-[#252525]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No upcoming activities in this category"
          description="Host a weekend sports meetup, terrace workshop, or book club for your block."
          actionLabel="Host Activity"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((ev) => (
            <div key={ev._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-[#858585]">
                  <span className="font-semibold text-[#F15A24]">{ev.category}</span>
                  <span className="tabular-nums">{new Date(ev.startAt).toLocaleString()}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-[#252525] mt-2">{ev.title}</h3>
                <p className="text-sm text-[#858585] mt-2 leading-relaxed">{ev.description}</p>
                <div className="mt-4 space-y-1 text-xs text-[#252525]">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#F15A24]" />
                    {ev.location}
                  </p>
                  <p className="flex items-center gap-1.5 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-[#F15A24]" />
                    {ev.participantsCount} / {ev.maxParticipants} going · Organizer: {ev.organizerId?.fullName}
                  </p>
                </div>
                {ev.participants.length > 0 && (
                  <p className="mt-2 text-xs text-[#858585]">
                    Participants: {ev.participants.map((p) => p?.fullName).filter(Boolean).join(', ')}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-[#EDE4DD] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleRsvp(ev._id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    ev.joinedByMe
                      ? 'border border-[#EDE4DD] bg-[#FFFAF7] text-[#252525] hover:border-red-400'
                      : 'bg-[#F15A24] hover:bg-[#D94A18] text-white'
                  }`}
                >
                  {ev.joinedByMe ? 'Leave Event' : 'Join Activity'}
                </button>
                {ev.joinedByMe && (
                  <button
                    type="button"
                    onClick={() => toggleReminder(ev._id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      ev.myReminderEnabled ? 'text-[#F15A24]' : 'text-[#858585]'
                    }`}
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    {ev.myReminderEnabled ? 'Reminder On' : 'Enable Reminder'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
