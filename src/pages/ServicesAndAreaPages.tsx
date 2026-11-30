import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Clock, MapPin, Phone, Plus, Search, ShieldCheck, Star, Store, Wrench } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { EmptyState, SkeletonCard, useToast } from '../components/ToastContext';
import type { IntegrationConfig } from '../types';

interface ServiceItem {
  _id: string;
  businessName: string;
  category: string;
  description: string;
  neighbourhood: string;
  hourlyRate: string;
  availability: string;
  isAvailableNow: boolean;
  phone: string;
  isVerified: boolean;
  ratingAvg: number;
  reviewsCount: number;
  reviews: Array<{ _id: string; rating: number; comment: string; authorId?: { fullName: string } }>;
}

const SERVICE_CATS = [
  'All',
  'Electricians',
  'Plumbers',
  'Carpenters',
  'Home cleaning',
  'AC repair',
  'Mechanics',
  'Tutors',
  'Salons',
  'Healthcare services',
  'Other local professionals',
];

export function ServicesPage() {
  const { showToast } = useToast();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [srvCat, setSrvCat] = useState('Electricians');
  const [description, setDescription] = useState('');
  const [hourlyRate, setHourlyRate] = useState('₹350 visit charge');
  const [availability, setAvailability] = useState('Mon–Sun · 8:00 AM – 8:00 PM');
  const [phone, setPhone] = useState('');

  const [reviewOpenId, setReviewOpenId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadServices = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (search.trim()) params.set('q', search.trim());
      if (availableOnly) params.set('availableOnly', 'true');
      const res = await apiFetch<{ services: ServiceItem[] }>(`/api/services?${params.toString()}`);
      setServices(res.services);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [category, availableOnly]);

  const registerService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/services', {
        method: 'POST',
        body: JSON.stringify({ businessName, category: srvCat, description, hourlyRate, availability, phone }),
      });
      showToast('Service provider profile registered!', 'success');
      setShowRegister(false);
      setBusinessName('');
      setDescription('');
      setPhone('');
      loadServices();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const submitReview = async (serviceId: string) => {
    if (!reviewComment.trim()) return;
    try {
      await apiFetch(`/api/services/${serviceId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: reviewComment }),
      });
      showToast('Review added!', 'success');
      setReviewOpenId(null);
      setReviewComment('');
      loadServices();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Local Services Marketplace</h1>
          <p className="text-sm text-[#858585]">
            Verified technicians, tutors, cleaners, and professionals reviewed by your neighbours.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRegister((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Register Service
        </button>
      </div>

      {showRegister && (
        <form onSubmit={registerService} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">List Your Local Service</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Business / Professional Name"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <select
              value={srvCat}
              onChange={(e) => setSrvCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {SERVICE_CATS.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              placeholder="Starting rate (e.g. ₹300 visit charge)"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contact phone"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <input
            type="text"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            placeholder="Availability schedule"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe specialties and tools carried"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Publish Profile
            </button>
            <button type="button" onClick={() => setShowRegister(false)} className="px-4 py-2 rounded-lg border border-[#EDE4DD] text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#858585] absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadServices()}
              placeholder="Search electrician, plumber, AC repair, location..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm focus:outline-none focus:border-[#F15A24]"
            />
          </div>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#EDE4DD] bg-white text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="accent-[#F15A24]"
            />
            Available Now
          </label>
          <button
            type="button"
            onClick={loadServices}
            className="px-4 py-2 rounded-lg bg-[#FFF0E8] text-[#F15A24] text-sm font-semibold"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg">
          {SERVICE_CATS.map((cat) => (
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
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No service providers match this filter"
          description="Try another service category or register a trusted neighbourhood technician."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {services.map((srv) => (
            <div key={srv._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#F15A24]">
                    {srv.category} · {srv.isVerified ? 'Verified Provider' : 'Pending Verification'}
                  </p>
                  <h3 className="font-display font-bold text-lg text-[#252525] mt-1">{srv.businessName}</h3>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-[#252525] flex items-center justify-end gap-1 tabular-nums">
                    <Star className="w-4 h-4 text-[#F15A24] fill-[#F15A24]" />
                    {srv.ratingAvg || 'New'}
                  </p>
                  <p className="text-[11px] text-[#858585] tabular-nums">{srv.reviewsCount} reviews</p>
                </div>
              </div>

              <p className="text-sm text-[#858585] leading-relaxed">{srv.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#252525] bg-[#FFFAF7] p-3 rounded-lg border border-[#EDE4DD]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#F15A24]" />
                  {srv.availability}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F15A24]" />
                  {srv.neighbourhood}
                </span>
                <span className="font-semibold tabular-nums">{srv.hourlyRate}</span>
                <span className="flex items-center gap-1.5 font-mono">
                  <Phone className="w-3.5 h-3.5 text-[#F15A24]" />
                  {srv.phone}
                </span>
              </div>

              {srv.reviews.length > 0 && (
                <div className="space-y-1.5 border-t border-[#EDE4DD] pt-3">
                  {srv.reviews.slice(0, 2).map((r) => (
                    <p key={r._id} className="text-xs text-[#858585]">
                      <span className="font-semibold text-[#252525]">{r.authorId?.fullName || 'Neighbour'}</span> ({r.rating}/5): “{r.comment}”
                    </p>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#EDE4DD]">
                <a
                  href={`tel:${srv.phone}`}
                  className="px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-xs font-semibold"
                >
                  Call Provider
                </a>
                <button
                  type="button"
                  onClick={() => setReviewOpenId(reviewOpenId === srv._id ? null : srv._id)}
                  className="text-xs font-semibold text-[#F15A24] hover:underline"
                >
                  Write a Review
                </button>
              </div>

              {reviewOpenId === srv._id && (
                <div className="pt-3 border-t border-[#EDE4DD] space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span>Rating:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className={`px-2 py-1 rounded ${rating === n ? 'bg-[#F15A24] text-white' : 'border border-[#EDE4DD]'}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share how the service went..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#EDE4DD] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => submitReview(srv._id)}
                      className="px-3 py-1.5 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface BusinessItem {
  _id: string;
  name: string;
  category: string;
  description: string;
  address: string;
  neighbourhood: string;
  lat: number;
  lng: number;
  isNewInArea: boolean;
  openHours: string;
  phone: string;
  isVerified: boolean;
}

const BUSINESS_CATS = [
  'All',
  'Grocery Store',
  'Restaurant & Cafe',
  'Medical Store',
  'Bakery',
  'Bookstore & Stationery',
  'Fitness & Wellness',
  'Shop & Retail',
];

export function NewInAreaPage(_props: { config?: IntegrationConfig | null }) {
  const { showToast } = useToast();
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [onlyNew, setOnlyNew] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedBiz, setSelectedBiz] = useState<BusinessItem | null>(null);

  const [name, setName] = useState('');
  const [bizCat, setBizCat] = useState('Shop & Retail');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [openHours, setOpenHours] = useState('8:00 AM – 9:30 PM');
  const [phone, setPhone] = useState('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());

  const loadBusinesses = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (onlyNew) params.set('onlyNew', 'true');
      const res = await apiFetch<{ businesses: BusinessItem[] }>(`/api/businesses?${params.toString()}`);
      setBusinesses(res.businesses);
      if (res.businesses.length > 0) setSelectedBiz(res.businesses[0]);
      else setSelectedBiz(null);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBusinesses();
  }, [category, onlyNew]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [12.9716, 77.6412],
      zoom: 15,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      markerMapRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerMapRef.current.clear();

    businesses.forEach((b) => {
      const isSelected = selectedBiz?._id === b._id;
      const pinIcon = L.divIcon({
        className: 'nexhood-map-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:${isSelected ? 34 : 28}px;height:${isSelected ? 34 : 28}px;border-radius:9999px;background:${isSelected ? '#252525' : '#F15A24'};border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.28);color:#FFFFFF;font-weight:700;font-size:12px;">${b.name.slice(0, 1).toUpperCase()}</div>`,
        iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
        iconAnchor: [isSelected ? 17 : 14, isSelected ? 17 : 14],
      });

      const marker = L.marker([b.lat, b.lng], { icon: pinIcon }).addTo(layer);
      marker.bindPopup(
        `<div style="font-family:Plus Jakarta Sans,sans-serif;min-width:170px;">
          <div style="font-weight:700;color:#252525;font-size:13px;">${b.name}</div>
          <div style="color:#F15A24;font-size:11px;font-weight:600;margin-top:2px;">${b.category}</div>
          <div style="color:#858585;font-size:11px;margin-top:4px;">${b.address}</div>
          <div style="color:#252525;font-size:11px;margin-top:2px;">Hours: ${b.openHours}</div>
        </div>`
      );
      marker.on('click', () => setSelectedBiz(b));
      markerMapRef.current.set(b._id, marker);
    });

    if (selectedBiz) {
      map.setView([selectedBiz.lat, selectedBiz.lng], 16, { animate: true });
      const activeMarker = markerMapRef.current.get(selectedBiz._id);
      if (activeMarker) activeMarker.openPopup();
    } else if (businesses.length > 0) {
      map.setView([businesses[0].lat, businesses[0].lng], 15);
    }
  }, [businesses, selectedBiz]);

  const addBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/businesses', {
        method: 'POST',
        body: JSON.stringify({ name, category: bizCat, description, address, openHours, phone }),
      });
      showToast('Business listed in New in Your Area!', 'success');
      setShowAdd(false);
      setName('');
      setDescription('');
      setAddress('');
      loadBusinesses();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">New in Your Area</h1>
          <p className="text-sm text-[#858585]">
            Discover newly opened cafes, grocery stores, medical stores, and local shops nearby.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Local Business
        </button>
      </div>

      {showAdd && (
        <form onSubmit={addBusiness} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">List a Neighbourhood Shop or Facility</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Business Name"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <select
              value={bizCat}
              onChange={(e) => setBizCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {BUSINESS_CATS.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shop / Street Address"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              value={openHours}
              onChange={(e) => setOpenHours(e.target.value)}
              placeholder="Open Hours"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number (optional)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What do you offer?"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Publish Business
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg border border-[#EDE4DD] text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* OpenStreetMap + Leaflet Interactive Map */}
      <div className="rounded-xl border border-[#EDE4DD] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#F15A24]" />
            <h2 className="font-semibold text-sm text-[#252525]">
              Neighbourhood Map {selectedBiz ? `· ${selectedBiz.name}` : ''}
            </h2>
          </div>
          <span className="text-xs text-[#858585]">
            OpenStreetMap + Leaflet · Zero API Key Required
          </span>
        </div>

        <div
          ref={mapContainerRef}
          className="relative z-0 w-full h-72 rounded-lg border border-[#EDE4DD] overflow-hidden bg-[#FFFAF7]"
        />

        {businesses.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-xs text-[#858585] tabular-nums">
              {selectedBiz
                ? `${selectedBiz.name} — ${selectedBiz.address} (${selectedBiz.lat.toFixed(4)}° N, ${selectedBiz.lng.toFixed(4)}° E)`
                : 'Select a pin on the map or a business card below.'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {businesses.slice(0, 5).map((b) => (
                <button
                  key={b._id}
                  type="button"
                  onClick={() => setSelectedBiz(b)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                    selectedBiz?._id === b._id
                      ? 'bg-[#F15A24] text-white border-[#F15A24]'
                      : 'bg-[#FFFAF7] text-[#252525] border-[#EDE4DD] hover:border-[#F15A24]'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg">
          {BUSINESS_CATS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                category === cat ? 'bg-white text-[#F15A24] font-semibold shadow-sm' : 'text-[#252525]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#252525] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyNew}
            onChange={(e) => setOnlyNew(e.target.checked)}
            className="accent-[#F15A24]"
          />
          Newly Opened Only
        </label>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : businesses.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No businesses found for this filter"
          description="Add a nearby shop, medical store, or cafe to help neighbours discover local places."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {businesses.map((b) => (
            <div
              key={b._id}
              onClick={() => setSelectedBiz(b)}
              className={`rounded-xl border p-6 bg-white cursor-pointer transition-colors ${
                selectedBiz?._id === b._id ? 'border-[#F15A24]' : 'border-[#EDE4DD] hover:border-[#F15A24]'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#858585]">
                <span className="font-semibold text-[#F15A24]">
                  {b.category} {b.isNewInArea ? '· Newly Opened' : ''}
                </span>
                {b.isVerified && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
              <h3 className="font-display font-bold text-lg text-[#252525] mt-2">{b.name}</h3>
              <p className="text-sm text-[#858585] mt-1.5 leading-relaxed">{b.description}</p>
              <div className="mt-4 pt-3 border-t border-[#EDE4DD] text-xs text-[#252525] space-y-1">
                <p>{b.address}</p>
                <p className="text-[#858585]">
                  Hours: {b.openHours} {b.phone ? `· ${b.phone}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
