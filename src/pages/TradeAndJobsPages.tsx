import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  ImagePlus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { apiFetch, uploadImageFile } from '../lib/api';
import { EmptyState, SkeletonCard, useToast } from '../components/ToastContext';
import type { User } from '../types';

interface JobItem {
  _id: string;
  employerId: string;
  title: string;
  companyName: string;
  category: string;
  description: string;
  jobType: string;
  payRange: string;
  location: string;
  status: 'Open' | 'Closed';
  applicationsCount: number;
  myApplication: { status: string; createdAt: string } | null;
}

const JOB_CATS = [
  'All',
  'Retail & Store',
  'Teaching & Tutoring',
  'Domestic & Care',
  'Tech & Freelance',
  'Delivery & Logistics',
  'Office & Admin',
];

export function JobsPage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [showPost, setShowPost] = useState(false);

  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobCat, setJobCat] = useState('Retail & Store');
  const [jobType, setJobType] = useState('Full-Time');
  const [payRange, setPayRange] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');

  const [viewingAppsFor, setViewingAppsFor] = useState<string | null>(null);
  const [applications, setApplications] = useState<
    Array<{ _id: string; coverNote: string; contactPhone: string; status: string; applicantId?: { fullName: string; email: string } }>
  >([]);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const q = category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
      const res = await apiFetch<{ jobs: JobItem[] }>(`/api/jobs${q}`);
      setJobs(res.jobs);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [category]);

  const createJob = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({ title, companyName, category: jobCat, jobType, payRange, location, description }),
      });
      showToast('Job vacancy published!', 'success');
      setShowPost(false);
      setTitle('');
      setCompanyName('');
      setPayRange('');
      setLocation('');
      setDescription('');
      loadJobs();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const applyJob = async (jobId: string) => {
    try {
      await apiFetch(`/api/jobs/${jobId}/apply`, {
        method: 'POST',
        body: JSON.stringify({ coverNote, contactPhone }),
      });
      showToast('Application submitted!', 'success');
      setApplyingJobId(null);
      setCoverNote('');
      loadJobs();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const loadApplications = async (jobId: string) => {
    if (viewingAppsFor === jobId) {
      setViewingAppsFor(null);
      return;
    }
    try {
      const res = await apiFetch<{ applications: typeof applications }>(`/api/jobs/${jobId}/applications`);
      setApplications(res.applications);
      setViewingAppsFor(jobId);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleJobStatus = async (job: JobItem) => {
    const nextStatus = job.status === 'Open' ? 'Closed' : 'Open';
    try {
      await apiFetch(`/api/jobs/${job._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Job marked ${nextStatus}`, 'info');
      loadJobs();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Local Jobs</h1>
          <p className="text-sm text-[#858585]">
            Walking-distance employment, part-time tutoring, and local shop openings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPost((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Post Vacancy
        </button>
      </div>

      {showPost && (
        <form onSubmit={createJob} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">Post a Local Vacancy</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Role Title"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Shop / Organization / Household"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <select
              value={jobCat}
              onChange={(e) => setJobCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {JOB_CATS.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Weekend">Weekend</option>
            </select>
            <input
              type="text"
              required
              value={payRange}
              onChange={(e) => setPayRange(e.target.value)}
              placeholder="Pay / Stipend (e.g. ₹15,000 / month)"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Exact Block / Street"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
          </div>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Shift timings and responsibilities"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Publish Job
            </button>
            <button type="button" onClick={() => setShowPost(false)} className="px-4 py-2 rounded-lg border border-[#EDE4DD] text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg w-fit">
        {JOB_CATS.map((cat) => (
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

      {loading ? (
        <SkeletonCard lines={4} />
      ) : jobs.length === 0 ? (
        <EmptyState icon={Briefcase} title="No local jobs posted here yet" description="Post a vacancy for your shop or home tutoring need." />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => {
            const isEmployer = Boolean(
              user && (job.employerId === user._id || user.role === 'Platform Administrator')
            );
            return (
              <div key={job._id} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#F15A24]">
                      {job.category} · {job.jobType} · {job.status}
                    </p>
                    <h3 className="font-display font-bold text-lg text-[#252525] mt-1">{job.title}</h3>
                    <p className="text-xs text-[#858585]">
                      {job.companyName} · {job.location}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-[#252525] tabular-nums">{job.payRange}</p>
                </div>

                <p className="text-sm text-[#858585] leading-relaxed">{job.description}</p>

                <div className="pt-3 border-t border-[#EDE4DD] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#858585] tabular-nums">{job.applicationsCount} application(s)</span>
                  <div className="flex flex-wrap gap-2">
                    {isEmployer && (
                      <>
                        <button
                          type="button"
                          onClick={() => loadApplications(job._id)}
                          className="px-3 py-1.5 rounded-lg border border-[#EDE4DD] text-xs font-semibold hover:border-[#F15A24]"
                        >
                          {viewingAppsFor === job._id ? 'Hide Applicants' : 'View Applicants'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleJobStatus(job)}
                          className="px-3 py-1.5 rounded-lg border border-[#EDE4DD] text-xs font-semibold"
                        >
                          {job.status === 'Open' ? 'Close Role' : 'Reopen'}
                        </button>
                      </>
                    )}
                    {!isEmployer && job.status === 'Open' && (
                      job.myApplication ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          Applied · Status: {job.myApplication.status}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setApplyingJobId(applyingJobId === job._id ? null : job._id)}
                          className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                        >
                          Apply Now
                        </button>
                      )
                    )}
                  </div>
                </div>

                {applyingJobId === job._id && (
                  <div className="pt-3 border-t border-[#EDE4DD] space-y-3">
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Your phone number"
                      className="w-full px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs"
                    />
                    <textarea
                      rows={2}
                      required
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder="Short note on your experience & availability"
                      className="w-full px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => applyJob(job._id)}
                      className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                    >
                      Submit Application
                    </button>
                  </div>
                )}

                {viewingAppsFor === job._id && (
                  <div className="pt-3 border-t border-[#EDE4DD] space-y-2">
                    <p className="text-xs font-semibold text-[#252525]">Received Applications</p>
                    {applications.length === 0 ? (
                      <p className="text-xs text-[#858585]">No applications received yet.</p>
                    ) : (
                      applications.map((app) => (
                        <div key={app._id} className="bg-[#FFFAF7] border border-[#EDE4DD] rounded-lg p-3 text-xs space-y-1">
                          <p className="font-semibold text-[#252525]">
                            {app.applicantId?.fullName} · {app.contactPhone}
                          </p>
                          <p className="text-[#858585]">{app.coverNote}</p>
                        </div>
                      ))
                    )}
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

interface ProductItem {
  _id: string;
  sellerId: { _id: string; fullName: string; verificationStatus: string; neighbourhood: string; flatNumber?: string };
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  imageUrl?: string;
  status: 'Available' | 'Reserved' | 'Sold';
  contactNote: string;
  savedByMe: boolean;
}

const PRODUCT_CATS = ['All', 'Furniture', 'Electronics', 'Bicycles & Sports', 'Books & Study', 'Home & Kitchen', 'Kids & Baby', 'Other'];

export function MarketplacePage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [prodCat, setProdCat] = useState('Furniture');
  const [condition, setCondition] = useState('Good');
  const [description, setDescription] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (search.trim()) params.set('q', search.trim());
      const res = await apiFetch<{ products: ProductItem[] }>(`/api/products?${params.toString()}`);
      setProducts(res.products);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [category]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      setImageUrl(url);
      showToast('Product photo uploaded', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const createListing = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ product: ProductItem }>('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          title,
          price: Number(price) || 0,
          category: prodCat,
          condition,
          description,
          contactNote,
          imageUrl,
        }),
      });
      setProducts((prev) => [res.product, ...prev]);
      showToast('Listing published to Buy & Sell!', 'success');
      setShowCreate(false);
      setTitle('');
      setPrice('');
      setDescription('');
      setImageUrl('');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleSave = async (productId: string) => {
    try {
      const res = await apiFetch<{ saved: boolean }>('/api/saved', {
        method: 'POST',
        body: JSON.stringify({ itemType: 'Product', itemId: productId }),
      });
      setProducts((prev) => prev.map((p) => (p._id === productId ? { ...p, savedByMe: res.saved } : p)));
      showToast(res.saved ? 'Saved to favourites' : 'Removed from favourites', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const updateStatus = async (productId: string, status: 'Available' | 'Reserved' | 'Sold') => {
    try {
      await apiFetch(`/api/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setProducts((prev) => prev.map((p) => (p._id === productId ? { ...p, status } : p)));
      showToast(`Listing marked ${status}`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteListing = async (productId: string) => {
    try {
      await apiFetch(`/api/products/${productId}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p._id !== productId));
      showToast('Listing removed', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#252525]">Buy & Sell Marketplace</h1>
          <p className="text-sm text-[#858585]">
            Neighbour-to-neighbour listings. Arrange direct inspection and payment in person—no middleman fees.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Sell an Item
        </button>
      </div>

      {showCreate && (
        <form onSubmit={createListing} className="rounded-xl border border-[#EDE4DD] bg-white p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#252525]">Create Neighbourhood Listing</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Item Title"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <input
              type="number"
              required
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price in ₹ (0 for Free)"
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
            />
            <select
              value={prodCat}
              onChange={(e) => setProdCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              {PRODUCT_CATS.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            >
              <option value="New">New</option>
              <option value="Like New">Like New</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
          </div>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Item condition, dimensions, and age"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#EDE4DD] text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <input
                type="text"
                value={contactNote}
                onChange={(e) => setContactNote(e.target.value)}
                placeholder="Pickup instruction (e.g. Gate A after 6 PM)"
                className="flex-1 px-3.5 py-2 rounded-lg border border-[#EDE4DD] text-sm"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs font-medium cursor-pointer">
                <ImagePlus className="w-4 h-4 text-[#F15A24]" />
                {uploading ? 'Uploading...' : 'Photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="hidden" />
              </label>
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#F15A24] text-white text-sm font-semibold">
              Publish Listing
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#858585] absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadProducts()}
              placeholder="Search cycles, study desks, appliances..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm"
            />
          </div>
          <button type="button" onClick={loadProducts} className="px-4 py-2 rounded-lg bg-[#FFF0E8] text-[#F15A24] text-sm font-semibold">
            Search
          </button>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg">
          {PRODUCT_CATS.map((cat) => (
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
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : products.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No listings found" description="List an item your neighbour might love." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((item) => {
            const isSeller = Boolean(
              user && (item.sellerId?._id === user._id || user.role === 'Platform Administrator')
            );
            return (
              <div key={item._id} className="rounded-xl border border-[#EDE4DD] bg-white overflow-hidden flex flex-col justify-between">
                <div>
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} referrerPolicy="no-referrer" className="w-full h-44 object-cover" />
                  ) : (
                    <div className="w-full h-32 bg-[#FFF0E8] flex items-center justify-center text-[#F15A24]">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs text-[#858585]">
                      <span>{item.category} · {item.condition}</span>
                      <span className={item.status === 'Available' ? 'text-emerald-700 font-semibold' : 'text-[#F15A24] font-semibold'}>
                        {item.status}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#252525] mt-1.5">{item.title}</h3>
                    <p className="text-lg font-bold text-[#F15A24] mt-1 tabular-nums">
                      {item.price === 0 ? 'Free / Giveaway' : `₹${item.price.toLocaleString('en-IN')}`}
                    </p>
                    <p className="text-xs text-[#858585] mt-2 line-clamp-2">{item.description}</p>
                    <p className="text-xs text-[#252525] mt-3 pt-2 border-t border-[#EDE4DD]">
                      Seller: {item.sellerId?.fullName} · {item.contactNote}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSave(item._id)}
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      item.savedByMe ? 'text-[#F15A24]' : 'text-[#858585] hover:text-[#F15A24]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${item.savedByMe ? 'fill-[#F15A24]' : ''}`} />
                    {item.savedByMe ? 'Saved' : 'Save'}
                  </button>
                  {isSeller && (
                    <div className="flex items-center gap-2">
                      <select
                        value={item.status}
                        onChange={(e) => updateStatus(item._id, e.target.value as ProductItem['status'])}
                        className="px-2 py-1 rounded border border-[#EDE4DD] text-xs"
                      >
                        <option value="Available">Available</option>
                        <option value="Reserved">Reserved</option>
                        <option value="Sold">Sold</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteListing(item._id)}
                        className="p-1.5 text-[#858585] hover:text-red-600"
                        title="Delete listing"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
