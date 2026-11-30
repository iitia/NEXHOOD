import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Edit3,
  Flag,
  Heart,
  ImagePlus,
  MessageCircle,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { apiFetch, uploadImageFile } from '../lib/api';
import { EmptyState, SkeletonCard, useToast } from '../components/ToastContext';
import type { User } from '../types';

interface FeedComment {
  _id: string;
  content: string;
  createdAt: string;
  authorId: { _id: string; fullName: string; role: string; avatarUrl?: string };
}

interface FeedPost {
  _id: string;
  content: string;
  category: string;
  imageUrl?: string;
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  createdAt: string;
  authorId: {
    _id: string;
    fullName: string;
    role: string;
    verificationStatus: string;
    neighbourhood: string;
    flatNumber?: string;
    avatarUrl?: string;
  };
  comments: FeedComment[];
}

const CATEGORIES = ['All', 'General', 'Recommendation', 'Safety', 'Lost & Found', 'Celebration', 'Question'];

export function FeedPage({ user }: { user: User | null }) {
  const { showToast } = useToast();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [content, setContent] = useState('');
  const [postCat, setPostCat] = useState('General');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const loadPosts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (search.trim()) params.set('q', search.trim());
      const res = await apiFetch<{ posts: FeedPost[] }>(`/api/posts?${params.toString()}`);
      setPosts(res.posts);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [category]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      setImageUrl(url);
      showToast('Photo uploaded', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ post: FeedPost }>('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ content, category: postCat, imageUrl }),
      });
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
      setImageUrl('');
      showToast('Post published to your neighbourhood feed', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleLike = async (postId: string) => {
    try {
      const res = await apiFetch<{ liked: boolean; likesCount: number }>(`/api/posts/${postId}/like`, {
        method: 'POST',
      });
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p))
      );
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleSave = async (postId: string) => {
    try {
      const res = await apiFetch<{ saved: boolean }>('/api/saved', {
        method: 'POST',
        body: JSON.stringify({ itemType: 'Post', itemId: postId }),
      });
      setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, savedByMe: res.saved } : p)));
      showToast(res.saved ? 'Saved to your profile' : 'Removed from saved', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const submitComment = async (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    try {
      const res = await apiFetch<{ comment: FeedComment; commentsCount: number }>(
        `/api/posts/${postId}/comments`,
        {
          method: 'POST',
          body: JSON.stringify({ content: text }),
        }
      );
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId
            ? { ...p, comments: [...p.comments, res.comment], commentsCount: res.commentsCount }
            : p
        )
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const saveEdit = async (postId: string) => {
    try {
      await apiFetch(`/api/posts/${postId}`, {
        method: 'PATCH',
        body: JSON.stringify({ content: editContent }),
      });
      setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, content: editContent } : p)));
      setEditingId(null);
      showToast('Post updated', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deletePost = async (postId: string) => {
    try {
      await apiFetch(`/api/posts/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      showToast('Post deleted', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const reportPost = async (postId: string) => {
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'Post',
          targetId: postId,
          reason: 'Flagged by resident for moderator review',
        }),
      });
      showToast('Reported to neighbourhood moderators', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const sharePost = async (post: FeedPost) => {
    const text = `${post.authorId.fullName} on NEXHOOD: ${post.content.slice(0, 120)}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast('Post snippet copied to clipboard', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#252525]">Community Feed</h1>
        <p className="text-sm text-[#858585]">
          Conversations, recommendations, and updates across {user?.neighbourhood || 'your neighbourhood'}.
        </p>
      </div>

      {/* Create Post Composer */}
      {user && (
      <form onSubmit={handleCreatePost} className="rounded-xl border border-[#EDE4DD] bg-white p-5 space-y-3">
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Share a recommendation, ask neighbours for help, or post a block update..."
          className="w-full rounded-lg border border-[#EDE4DD] p-3 text-sm focus:outline-none focus:border-[#F15A24] resize-none"
        />
        {imageUrl && (
          <div className="relative rounded-lg overflow-hidden border border-[#EDE4DD] max-h-56">
            <img src={imageUrl} alt="Uploaded preview" referrerPolicy="no-referrer" className="w-full h-48 object-cover" />
            <button
              type="button"
              onClick={() => setImageUrl('')}
              className="absolute top-2 right-2 px-2.5 py-1 rounded bg-black/70 text-white text-xs"
            >
              Remove
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <select
              value={postCat}
              onChange={(e) => setPostCat(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#EDE4DD] bg-white text-xs font-medium focus:outline-none focus:border-[#F15A24]"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#EDE4DD] hover:border-[#F15A24] text-xs font-medium cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#F15A24]" />
              <span>{uploading ? 'Uploading...' : 'Add Photo'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImagePick} className="hidden" />
            </label>
          </div>
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="px-5 py-2 rounded-lg bg-[#F15A24] hover:bg-[#D94A18] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {submitting ? 'Posting...' : 'Publish Post'}
          </button>
        </div>
      </form>
      )}

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#858585] absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadPosts()}
              placeholder="Search community posts..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#EDE4DD] bg-white text-sm focus:outline-none focus:border-[#F15A24]"
            />
          </div>
          <button
            type="button"
            onClick={loadPosts}
            className="px-4 py-2 rounded-lg border border-[#EDE4DD] bg-white hover:border-[#F15A24] text-sm font-semibold"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#FFF0E8] rounded-lg">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat ? 'bg-white text-[#F15A24] font-semibold shadow-sm' : 'text-[#252525] hover:text-[#F15A24]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="No posts match this filter yet"
          description="Start the conversation by sharing a neighbourhood update or recommendation above."
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const isOwner = Boolean(user && post.authorId?._id === user._id);
            const isMod = Boolean(user && ['Platform Administrator', 'Society Administrator'].includes(user.role));
            return (
              <article key={post._id} className="rounded-xl border border-[#EDE4DD] bg-white p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={post.authorId?.avatarUrl || '/src/assets/images/avatar_resident_default_1796055906238.jpg'}
                      alt={post.authorId?.fullName || 'Resident'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover border border-[#EDE4DD] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#252525] truncate">
                        {post.authorId?.fullName}
                      </p>
                      <p className="text-xs text-[#858585] truncate">
                        {post.authorId?.verificationStatus === 'verified' ? 'Verified' : 'Unverified'} · {post.category} ·{' '}
                        <span className="tabular-nums">{new Date(post.createdAt).toLocaleString()}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(post._id);
                          setEditContent(post.content);
                        }}
                        className="p-1.5 text-[#858585] hover:text-[#F15A24]"
                        title="Edit post"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                    {(isOwner || isMod) && (
                      <button
                        type="button"
                        onClick={() => deletePost(post._id)}
                        className="p-1.5 text-[#858585] hover:text-red-600"
                        title="Delete post"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() => reportPost(post._id)}
                        className="p-1.5 text-[#858585] hover:text-red-600"
                        title="Report post"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {editingId === post._id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full rounded-lg border border-[#EDE4DD] p-2.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => saveEdit(post._id)}
                        className="px-3 py-1.5 rounded-lg bg-[#F15A24] text-white text-xs font-semibold"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg border border-[#EDE4DD] text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#252525] leading-relaxed whitespace-pre-line">{post.content}</p>
                )}

                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt="Community post attachment"
                    referrerPolicy="no-referrer"
                    className="w-full max-h-80 object-cover rounded-lg border border-[#EDE4DD]"
                  />
                )}

                <div className="pt-3 border-t border-[#EDE4DD] flex items-center justify-between text-xs font-medium text-[#858585]">
                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => toggleLike(post._id)}
                      className={`inline-flex items-center gap-1.5 transition-colors ${
                        post.likedByMe ? 'text-[#F15A24] font-semibold' : 'hover:text-[#F15A24]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-[#F15A24]' : ''}`} />
                      <span className="tabular-nums">{post.likesCount}</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4" />
                      <span className="tabular-nums">{post.commentsCount}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => sharePost(post)}
                      className="inline-flex items-center gap-1.5 hover:text-[#F15A24]"
                    >
                      <Share2 className="w-4 h-4" />
                      Share
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSave(post._id)}
                    className={`inline-flex items-center gap-1 ${
                      post.savedByMe ? 'text-[#F15A24] font-semibold' : 'hover:text-[#F15A24]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${post.savedByMe ? 'fill-[#F15A24]' : ''}`} />
                    {post.savedByMe ? 'Saved' : 'Save'}
                  </button>
                </div>

                {/* Comments */}
                {post.comments.length > 0 && (
                  <div className="pt-3 border-t border-[#EDE4DD] space-y-2">
                    {post.comments.map((c) => (
                      <div key={c._id} className="bg-[#FFFAF7] rounded-lg px-3 py-2 text-xs">
                        <span className="font-semibold text-[#252525]">{c.authorId?.fullName}: </span>
                        <span className="text-[#252525]/90">{c.content}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={commentInputs[post._id] || ''}
                    onChange={(e) => setCommentInputs((prev) => ({ ...prev, [post._id]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && submitComment(post._id)}
                    placeholder="Write a comment..."
                    className="flex-1 px-3 py-2 rounded-lg border border-[#EDE4DD] text-xs focus:outline-none focus:border-[#F15A24]"
                  />
                  <button
                    type="button"
                    onClick={() => submitComment(post._id)}
                    className="px-3.5 py-2 rounded-lg bg-[#FFF0E8] hover:bg-[#F15A24] hover:text-white text-[#F15A24] text-xs font-semibold transition-colors"
                  >
                    Reply
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
