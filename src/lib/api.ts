import {
  createId,
  db,
  ensureDbSeeded,
  hashPasswordLocal,
  resetDemoDatabase,
  runLocalMitraAssistant,
  screenNukkadReportLocal,
  toPublicUser,
  verifyPasswordLocal,
  type DbUser,
} from './db';
import type { PageId, UserRole } from '../types';

const SESSION_STORAGE_KEY = 'nexhood_demo_session_id';

let inMemoryToken: string | null =
  typeof window !== 'undefined' ? window.localStorage.getItem(SESSION_STORAGE_KEY) : null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

function cleanStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanImageUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('/src/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  return '';
}

function parseBody(body: BodyInit | null | undefined): Record<string, unknown> {
  if (!body || typeof body !== 'string') return {};
  try {
    return JSON.parse(body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function getCurrentUser(): Promise<DbUser | null> {
  const token = getAuthToken();
  if (!token) return null;
  const session = await db.sessions.get(token);
  if (!session) {
    setAuthToken(null);
    return null;
  }
  const user = await db.users.get(session.userId);
  if (!user || user.isSuspended) {
    setAuthToken(null);
    return null;
  }
  return user;
}

async function requireUser(): Promise<DbUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error('Please sign in to continue.');
  return user;
}

function requireAdminRole(user: DbUser, roles: UserRole[] = ['Society Administrator', 'Platform Administrator']) {
  if (!roles.includes(user.role)) {
    throw new Error('Administrator permission required for this action.');
  }
}

async function createNotification(
  userId: string,
  type: string,
  title: string,
  message: string,
  linkPage: PageId
) {
  await db.notifications.add({
    _id: createId(),
    userId,
    type,
    title,
    message,
    linkPage,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

async function logAudit(actorId: string, action: string, entityType: string, entityId: string, details: string) {
  await db.auditLogs.add({
    _id: createId(),
    actorId,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
}

async function userMap(): Promise<Map<string, DbUser>> {
  const all = await db.users.toArray();
  return new Map(all.map((u) => [u._id, u]));
}

export async function uploadImageFile(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be 5MB or smaller.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxW = 1100;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function apiFetch<T = unknown>(
  rawPath: string,
  options: RequestInit = {}
): Promise<T> {
  await ensureDbSeeded();

  const method = (options.method || 'GET').toUpperCase();
  const [pathname, queryString] = rawPath.split('?');
  const params = new URLSearchParams(queryString || '');
  const body = parseBody(options.body);

  // ---------------- CONFIG & PUBLIC STATS ----------------
  if (pathname === '/api/config/integrations' && method === 'GET') {
    return {
      storageMode: 'IndexedDB (Dexie.js)',
      authMode: 'Local Demo Auth (bcryptjs)',
      mapProvider: 'Leaflet + OpenStreetMap',
      aiMode: 'Local Rule-Based Demo',
    } as T;
  }

  if (pathname === '/api/public/stats' && method === 'GET') {
    const [residentsCount, verifiedCount, societiesCount, servicesCount, businessesCount, postsCount] =
      await Promise.all([
        db.users.count(),
        db.users.where('verificationStatus').equals('verified').count(),
        db.societies.count(),
        db.serviceProviders.count(),
        db.businesses.count(),
        db.posts.filter((p) => !p.isHidden).count(),
      ]);
    return { residentsCount, verifiedCount, societiesCount, servicesCount, businessesCount, postsCount } as T;
  }

  // ---------------- LOCAL DEMO AUTHENTICATION ----------------
  if (pathname === '/api/auth/register' && method === 'POST') {
    const email = cleanStr(body.email, 180).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const fullName = cleanStr(body.fullName, 120);
    const neighbourhood = cleanStr(body.neighbourhood, 120) || 'Indiranagar Sector 4';
    const flatNumber = cleanStr(body.flatNumber, 60);
    const phone = cleanStr(body.phone, 30);
    const requestedRole = cleanStr(body.role, 50) as UserRole;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please provide a valid email address.');
    }
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }
    if (!fullName) {
      throw new Error('Full name is required.');
    }

    const existing = await db.users.where('email').equals(email).first();
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const allowedRoles: UserRole[] = [
      'Resident',
      'Local Business',
      'Service Provider',
      'Society Administrator',
    ];
    const role: UserRole = allowedRoles.includes(requestedRole) ? requestedRole : 'Resident';

    const newUser: DbUser = {
      _id: createId(),
      email,
      passwordHash: hashPasswordLocal(password),
      fullName,
      role,
      verificationStatus: 'unverified',
      neighbourhood,
      societyId: null,
      flatNumber,
      phone,
      avatarUrl: '/src/assets/images/avatar_resident_default_1796055906238.jpg',
      notificationPrefs: { comments: true, events: true, nukkadAlerts: true, societyUpdates: true },
      privacyPrefs: { showFlatNumber: true, allowCarpoolMessages: true },
      createdAt: new Date().toISOString(),
    };

    await db.users.add(newUser);
    await createNotification(
      newUser._id,
      'verification',
      'Complete Your Resident Verification',
      'Welcome to NEXHOOD! Submit your address note in Profile to request verified neighbour status.',
      'profile'
    );

    const token = createId();
    await db.sessions.add({ _id: token, userId: newUser._id, createdAt: new Date().toISOString() });
    setAuthToken(token);

    return { token, user: toPublicUser(newUser) } as T;
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const email = cleanStr(body.email, 180).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) throw new Error('Email and password are required.');

    const user = await db.users.where('email').equals(email).first();
    if (!user || !verifyPasswordLocal(password, user.passwordHash)) {
      throw new Error('Invalid email or password.');
    }
    if (user.isSuspended) {
      throw new Error('This account has been suspended.');
    }

    const token = createId();
    await db.sessions.add({ _id: token, userId: user._id, createdAt: new Date().toISOString() });
    setAuthToken(token);

    const society = user.societyId ? await db.societies.get(user.societyId) : null;
    return { token, user: toPublicUser(user, society) } as T;
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = getAuthToken();
    if (token) await db.sessions.delete(token);
    setAuthToken(null);
    return { ok: true } as T;
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = await requireUser();
    const society = user.societyId ? await db.societies.get(user.societyId) : null;
    return { user: toPublicUser(user, society) } as T;
  }

  if (pathname === '/api/auth/forgot-password' && method === 'POST') {
    const email = cleanStr(body.email, 180).toLowerCase();
    if (!email) throw new Error('Please enter your registered email address.');
    const user = await db.users.where('email').equals(email).first();
    if (!user) {
      return {
        ok: true,
        message: 'If an account matches that email in local storage, a demo reset code has been generated.',
      } as T;
    }
    const rawToken = `NXH-${Math.floor(100000 + Math.random() * 900000)}`;
    await db.resetTokens.where('email').equals(email).delete();
    await db.resetTokens.add({
      _id: createId(),
      email,
      token: rawToken,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    });
    return {
      ok: true,
      message: 'Local demo reset code generated. Enter it below to set a new password.',
      previewResetToken: rawToken,
    } as T;
  }

  if (pathname === '/api/auth/reset-password' && method === 'POST') {
    const email = cleanStr(body.email, 180).toLowerCase();
    const token = cleanStr(body.token, 128);
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!email || !token || newPassword.length < 8) {
      throw new Error('Valid email, reset code, and 8+ character password are required.');
    }
    const rec = await db.resetTokens.where('email').equals(email).first();
    if (!rec || rec.token !== token || new Date(rec.expiresAt).getTime() < Date.now()) {
      throw new Error('Reset code is invalid or expired.');
    }
    const user = await db.users.where('email').equals(email).first();
    if (!user) throw new Error('Account not found.');
    await db.users.update(user._id, { passwordHash: hashPasswordLocal(newPassword) });
    await db.resetTokens.delete(rec._id);
    return { ok: true, message: 'Password updated in local IndexedDB. You can now sign in.' } as T;
  }

  if (pathname === '/api/auth/profile' && method === 'PATCH') {
    const user = await requireUser();
    const patch: Partial<DbUser> = {};
    if (typeof body.fullName === 'string' && body.fullName.trim()) patch.fullName = cleanStr(body.fullName, 120);
    if (typeof body.neighbourhood === 'string' && body.neighbourhood.trim()) patch.neighbourhood = cleanStr(body.neighbourhood, 120);
    if (typeof body.flatNumber === 'string') patch.flatNumber = cleanStr(body.flatNumber, 60);
    if (typeof body.phone === 'string') patch.phone = cleanStr(body.phone, 30);
    if (typeof body.bio === 'string') patch.bio = cleanStr(body.bio, 500);
    if (typeof body.isPhonePublic === 'boolean') patch.isPhonePublic = body.isPhonePublic;
    if (typeof body.avatarUrl === 'string') {
      const cleanUrl = cleanImageUrl(body.avatarUrl);
      if (cleanUrl) patch.avatarUrl = cleanUrl;
    }
    if (body.notificationPrefs && typeof body.notificationPrefs === 'object') {
      const np = body.notificationPrefs as Record<string, unknown>;
      patch.notificationPrefs = {
        comments: Boolean(np.comments),
        events: Boolean(np.events),
        nukkadAlerts: Boolean(np.nukkadAlerts),
        societyUpdates: Boolean(np.societyUpdates),
      };
    }
    if (body.privacyPrefs && typeof body.privacyPrefs === 'object') {
      const pp = body.privacyPrefs as Record<string, unknown>;
      patch.privacyPrefs = {
        showFlatNumber: Boolean(pp.showFlatNumber),
        allowCarpoolMessages: Boolean(pp.allowCarpoolMessages),
      };
    }

    await db.users.update(user._id, patch);
    const updated = (await db.users.get(user._id))!;
    const society = updated.societyId ? await db.societies.get(updated.societyId) : null;
    return { user: toPublicUser(updated, society) } as T;
  }

  if (pathname === '/api/auth/request-verification' && method === 'POST') {
    const user = await requireUser();
    const note = cleanStr(body.verificationDocNote, 500);
    const flatNumber = cleanStr(body.flatNumber, 60);
    if (!note) throw new Error('Please enter flat/address proof details for verification review.');

    await db.users.update(user._id, {
      verificationStatus: 'pending',
      verificationDocNote: note,
      ...(flatNumber ? { flatNumber } : {}),
    });

    const admins = await db.users
      .filter((u) => ['Society Administrator', 'Platform Administrator'].includes(u.role))
      .toArray();
    for (const adm of admins) {
      await createNotification(
        adm._id,
        'verification',
        'New Verification Request',
        `${user.fullName} (${user.neighbourhood}) requested resident verification.`,
        'admin'
      );
    }

    const updated = (await db.users.get(user._id))!;
    return { user: toPublicUser(updated) } as T;
  }

  if (pathname === '/api/demo/switch-role' && method === 'POST') {
    const user = await requireUser();
    const role = cleanStr(body.role, 60) as UserRole;
    const validRoles: UserRole[] = [
      'Resident',
      'Local Business',
      'Service Provider',
      'Society Administrator',
      'Platform Administrator',
    ];
    if (!validRoles.includes(role)) throw new Error('Invalid role selected.');
    await db.users.update(user._id, { role });
    await logAudit(user._id, 'DEMO_SWITCH_ROLE', 'User', user._id, `Switched local demo role to ${role}`);
    const updated = (await db.users.get(user._id))!;
    const society = updated.societyId ? await db.societies.get(updated.societyId) : null;
    return { user: toPublicUser(updated, society) } as T;
  }

  if (pathname === '/api/demo/reset-db' && method === 'POST') {
    await resetDemoDatabase();
    setAuthToken(null);
    return { ok: true } as T;
  }

  // ---------------- COMMUNITY FEED (POSTS, LIKES, COMMENTS) ----------------
  if (pathname === '/api/posts' && method === 'GET') {
    const viewer = await getCurrentUser();
    const category = cleanStr(params.get('category'), 60);
    const q = cleanStr(params.get('q'), 120).toLowerCase();

    let posts = await db.posts.orderBy('createdAt').reverse().filter((p) => !p.isHidden).toArray();
    if (category && category !== 'All') posts = posts.filter((p) => p.category === category);
    if (q) posts = posts.filter((p) => p.content.toLowerCase().includes(q));

    const [users, allComments, viewerLikes, viewerSaved] = await Promise.all([
      userMap(),
      db.comments.orderBy('createdAt').toArray(),
      viewer ? db.likes.where('userId').equals(viewer._id).toArray() : Promise.resolve([]),
      viewer ? db.savedItems.where('userId').equals(viewer._id).toArray() : Promise.resolve([]),
    ]);

    const likedSet = new Set(viewerLikes.map((l) => l.postId));
    const savedSet = new Set(viewerSaved.filter((s) => s.itemType === 'Post').map((s) => s.itemId));

    const enriched = posts.map((p) => {
      const author = users.get(p.authorId);
      const postComments = allComments
        .filter((c) => c.postId === p._id)
        .map((c) => {
          const ca = users.get(c.authorId);
          return {
            ...c,
            authorId: {
              _id: ca?._id || c.authorId,
              fullName: ca?.fullName || 'Resident',
              role: ca?.role || 'Resident',
              avatarUrl: ca?.avatarUrl,
            },
          };
        });
      return {
        ...p,
        likedByMe: likedSet.has(p._id),
        savedByMe: savedSet.has(p._id),
        authorId: {
          _id: author?._id || p.authorId,
          fullName: author?.fullName || 'Resident',
          role: author?.role || 'Resident',
          verificationStatus: author?.verificationStatus || 'unverified',
          neighbourhood: author?.neighbourhood || p.neighbourhood,
          flatNumber: author?.flatNumber,
          avatarUrl: author?.avatarUrl,
        },
        comments: postComments,
      };
    });

    return { posts: enriched, total: enriched.length, page: 1, totalPages: 1 } as T;
  }

  if (pathname === '/api/posts' && method === 'POST') {
    const user = await requireUser();
    const content = cleanStr(body.content, 3000);
    const category = cleanStr(body.category, 60) || 'General';
    const imageUrl = cleanImageUrl(body.imageUrl);
    if (!content) throw new Error('Post content cannot be empty.');

    const post = {
      _id: createId(),
      authorId: user._id,
      neighbourhood: user.neighbourhood,
      societyId: user.societyId || null,
      category,
      content,
      imageUrl: imageUrl || undefined,
      likesCount: 0,
      commentsCount: 0,
      isHidden: false,
      createdAt: new Date().toISOString(),
    };
    await db.posts.add(post);
    return {
      post: {
        ...post,
        likedByMe: false,
        savedByMe: false,
        comments: [],
        authorId: {
          _id: user._id,
          fullName: user.fullName,
          role: user.role,
          verificationStatus: user.verificationStatus,
          neighbourhood: user.neighbourhood,
          flatNumber: user.flatNumber,
          avatarUrl: user.avatarUrl,
        },
      },
    } as T;
  }

  const postMatch = pathname.match(/^\/api\/posts\/([^/]+)$/);
  if (postMatch && method === 'PATCH') {
    const user = await requireUser();
    const id = postMatch[1];
    const post = await db.posts.get(id);
    if (!post) throw new Error('Post not found');
    if (post.authorId !== user._id && user.role !== 'Platform Administrator') {
      throw new Error('You can only edit your own posts.');
    }
    const patch: Partial<typeof post> = {};
    if (typeof body.content === 'string' && body.content.trim()) patch.content = cleanStr(body.content, 3000);
    if (typeof body.category === 'string') patch.category = cleanStr(body.category, 60);
    await db.posts.update(id, patch);
    return { post: await db.posts.get(id) } as T;
  }

  if (postMatch && method === 'DELETE') {
    const user = await requireUser();
    const id = postMatch[1];
    const post = await db.posts.get(id);
    if (!post) throw new Error('Post not found');
    const isAdmin = ['Platform Administrator', 'Society Administrator'].includes(user.role);
    if (post.authorId !== user._id && !isAdmin) {
      throw new Error('You can only delete your own posts.');
    }
    await Promise.all([
      db.posts.delete(id),
      db.likes.where('postId').equals(id).delete(),
      db.comments.where('postId').equals(id).delete(),
    ]);
    return { ok: true } as T;
  }

  const likeMatch = pathname.match(/^\/api\/posts\/([^/]+)\/like$/);
  if (likeMatch && method === 'POST') {
    const user = await requireUser();
    const id = likeMatch[1];
    const post = await db.posts.get(id);
    if (!post) throw new Error('Post not found');

    const existing = await db.likes.where('[postId+userId]').equals([id, user._id]).first();
    let liked = false;
    let nextCount = post.likesCount;
    if (existing) {
      await db.likes.delete(existing._id);
      nextCount = Math.max(0, post.likesCount - 1);
    } else {
      await db.likes.add({ _id: createId(), postId: id, userId: user._id, createdAt: new Date().toISOString() });
      nextCount = post.likesCount + 1;
      liked = true;
      if (post.authorId !== user._id) {
        await createNotification(post.authorId, 'like', 'New Like on Your Post', `${user.fullName} liked your community post.`, 'feed');
      }
    }
    await db.posts.update(id, { likesCount: nextCount });
    return { liked, likesCount: nextCount } as T;
  }

  const commentMatch = pathname.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (commentMatch && method === 'POST') {
    const user = await requireUser();
    const id = commentMatch[1];
    const content = cleanStr(body.content, 1000);
    if (!content) throw new Error('Comment text is required.');
    const post = await db.posts.get(id);
    if (!post) throw new Error('Post not found');

    const comment = {
      _id: createId(),
      postId: id,
      authorId: user._id,
      content,
      createdAt: new Date().toISOString(),
    };
    await db.comments.add(comment);
    const nextCount = post.commentsCount + 1;
    await db.posts.update(id, { commentsCount: nextCount });

    if (post.authorId !== user._id) {
      await createNotification(
        post.authorId,
        'comment',
        'New Comment on Your Post',
        `${user.fullName} commented: "${content.slice(0, 60)}"`,
        'feed'
      );
    }

    return {
      comment: {
        ...comment,
        authorId: { _id: user._id, fullName: user.fullName, role: user.role, avatarUrl: user.avatarUrl },
      },
      commentsCount: nextCount,
    } as T;
  }

  if (pathname === '/api/reports' && method === 'POST') {
    const user = await requireUser();
    const targetType = cleanStr(body.targetType, 40);
    const targetId = cleanStr(body.targetId, 80);
    const reason = cleanStr(body.reason, 500);
    if (!targetId || !reason || !['Post', 'NewsReport', 'Product', 'Comment'].includes(targetType)) {
      throw new Error('Valid report target and reason are required.');
    }
    const report = {
      _id: createId(),
      reporterId: user._id,
      targetType,
      targetId,
      reason,
      status: 'Open' as const,
      createdAt: new Date().toISOString(),
    };
    await db.reports.add(report);
    return { report } as T;
  }

  // ---------------- SOCIETIES ----------------
  if (pathname === '/api/societies' && method === 'GET') {
    const viewer = await getCurrentUser();
    const societies = await db.societies.toArray();
    societies.sort((a, b) => b.memberCount - a.memberCount);
    const memberships = viewer ? await db.societyMembers.where('userId').equals(viewer._id).toArray() : [];
    const memberMap = new Map(memberships.map((m) => [m.societyId, m]));
    return {
      societies: societies.map((s) => ({ ...s, myMembership: memberMap.get(s._id) || null })),
    } as T;
  }

  if (pathname === '/api/societies' && method === 'POST') {
    const user = await requireUser();
    const name = cleanStr(body.name, 140);
    const address = cleanStr(body.address, 200);
    const description = cleanStr(body.description, 1000);
    const isPrivate = body.isPrivate !== false;
    const rules = Array.isArray(body.rules)
      ? body.rules.map((r) => cleanStr(r, 240)).filter(Boolean)
      : [];
    if (!name || !address) throw new Error('Society name and street address are required.');

    const society = {
      _id: createId(),
      name,
      address,
      neighbourhood: cleanStr(body.neighbourhood, 120) || user.neighbourhood,
      city: cleanStr(body.city, 80) || 'Bengaluru',
      description,
      maintenanceSchedule: cleanStr(body.maintenanceSchedule, 300) || 'Monthly maintenance on 1st Sunday',
      isPrivate,
      rules,
      createdBy: user._id,
      adminIds: [user._id],
      memberCount: 1,
      createdAt: new Date().toISOString(),
    };
    await db.societies.add(society);
    await db.societyMembers.add({
      _id: createId(),
      societyId: society._id,
      userId: user._id,
      roleInSociety: 'Admin',
      status: 'approved',
      flatNumber: user.flatNumber || '',
      createdAt: new Date().toISOString(),
    });
    await db.users.update(user._id, { societyId: society._id });
    return { society } as T;
  }

  const socJoinMatch = pathname.match(/^\/api\/societies\/([^/]+)\/join$/);
  if (socJoinMatch && method === 'POST') {
    const user = await requireUser();
    const id = socJoinMatch[1];
    const society = await db.societies.get(id);
    if (!society) throw new Error('Society not found');
    const existing = await db.societyMembers.where('[societyId+userId]').equals([id, user._id]).first();
    if (existing) return { membership: existing } as T;

    const status = society.isPrivate ? 'pending' : 'approved';
    const membership = {
      _id: createId(),
      societyId: id,
      userId: user._id,
      roleInSociety: 'Member' as const,
      status: status as 'pending' | 'approved',
      flatNumber: cleanStr(body.flatNumber, 60) || user.flatNumber || '',
      createdAt: new Date().toISOString(),
    };
    await db.societyMembers.add(membership);
    if (status === 'approved') {
      await db.societies.update(id, { memberCount: society.memberCount + 1 });
      await db.users.update(user._id, { societyId: id });
    } else {
      for (const admId of society.adminIds) {
        await createNotification(admId, 'society', 'Society Join Request', `${user.fullName} requested to join ${society.name}.`, 'societies');
      }
    }
    return { membership } as T;
  }

  const socAnnMatch = pathname.match(/^\/api\/societies\/([^/]+)\/announcements$/);
  if (socAnnMatch && method === 'POST') {
    const user = await requireUser();
    const id = socAnnMatch[1];
    const membership = await db.societyMembers.where('[societyId+userId]').equals([id, user._id]).first();
    const isAdmin = user.role === 'Platform Administrator';
    if ((!membership || membership.status !== 'approved') && !isAdmin) {
      throw new Error('Only approved society members can post here.');
    }
    const title = cleanStr(body.title, 180);
    const content = cleanStr(body.content, 3000);
    const type = ['Announcement', 'Maintenance', 'Discussion'].includes(String(body.type))
      ? (body.type as 'Announcement' | 'Maintenance' | 'Discussion')
      : 'Announcement';
    if ((type === 'Announcement' || type === 'Maintenance') && membership?.roleInSociety !== 'Admin' && !isAdmin && user.role !== 'Society Administrator') {
      throw new Error('Only society administrators can post official announcements or maintenance notices.');
    }
    if (!title || !content) throw new Error('Title and message are required.');

    const item = {
      _id: createId(),
      societyId: id,
      authorId: user._id,
      title,
      content,
      type,
      isPinned: false,
      createdAt: new Date().toISOString(),
    };
    await db.societyAnnouncements.add(item);

    const approved = await db.societyMembers.where('societyId').equals(id).filter((m) => m.status === 'approved').toArray();
    for (const m of approved) {
      if (m.userId !== user._id) {
        await createNotification(m.userId, 'society', `Society ${type}`, title, 'societies');
      }
    }

    return { announcement: { ...item, authorId: { fullName: user.fullName, role: user.role } } } as T;
  }

  const socMemMatch = pathname.match(/^\/api\/societies\/([^/]+)\/members\/([^/]+)$/);
  if (socMemMatch && method === 'PATCH') {
    const user = await requireUser();
    const [, id, memberId] = socMemMatch;
    const status = ['approved', 'rejected'].includes(String(body.status)) ? (body.status as 'approved' | 'rejected') : null;
    if (!status) throw new Error('Invalid status');
    const society = await db.societies.get(id);
    if (!society) throw new Error('Society not found');

    const isSocietyAdmin =
      society.adminIds.includes(user._id) || ['Platform Administrator', 'Society Administrator'].includes(user.role);
    if (!isSocietyAdmin) throw new Error('Society administrator permission required.');

    const member = await db.societyMembers.get(memberId);
    if (!member || member.societyId !== id) throw new Error('Membership not found');
    const prev = member.status;
    await db.societyMembers.update(memberId, { status });
    if (status === 'approved' && prev !== 'approved') {
      await db.societies.update(id, { memberCount: society.memberCount + 1 });
      await db.users.update(member.userId, { societyId: id });
      await createNotification(member.userId, 'society', 'Society Membership Approved', `You are now a member of ${society.name}.`, 'societies');
    }
    return { member: await db.societyMembers.get(memberId) } as T;
  }

  const socDetailMatch = pathname.match(/^\/api\/societies\/([^/]+)$/);
  if (socDetailMatch && method === 'GET') {
    const user = await requireUser();
    const id = socDetailMatch[1];
    const society = await db.societies.get(id);
    if (!society) throw new Error('Society not found');

    const myMembership = await db.societyMembers.where('[societyId+userId]').equals([id, user._id]).first();
    const isApproved = myMembership?.status === 'approved' || user.role === 'Platform Administrator';
    if (society.isPrivate && !isApproved) {
      return {
        society: {
          _id: society._id,
          name: society.name,
          neighbourhood: society.neighbourhood,
          city: society.city,
          description: society.description,
          isPrivate: society.isPrivate,
          memberCount: society.memberCount,
        },
        restricted: true,
        myMembership: myMembership || null,
        announcements: [],
        members: [],
        events: [],
      } as T;
    }

    const [users, announcements, members, events] = await Promise.all([
      userMap(),
      db.societyAnnouncements.where('societyId').equals(id).toArray(),
      db.societyMembers.where('societyId').equals(id).toArray(),
      db.events.where('societyId').equals(id).toArray(),
    ]);

    announcements.sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.createdAt.localeCompare(a.createdAt));

    return {
      society,
      restricted: false,
      myMembership: myMembership || null,
      announcements: announcements.map((a) => {
        const u = users.get(a.authorId);
        return { ...a, authorId: { fullName: u?.fullName || 'Member', role: u?.role || 'Resident' } };
      }),
      members: members.map((m) => {
        const u = users.get(m.userId);
        return {
          ...m,
          userId: {
            _id: u?._id || m.userId,
            fullName: u?.fullName || 'Resident',
            role: u?.role || 'Resident',
            verificationStatus: u?.verificationStatus || 'unverified',
            flatNumber: u?.flatNumber,
            avatarUrl: u?.avatarUrl,
          },
        };
      }),
      events,
    } as T;
  }

  // ---------------- EVENTS (ACTIVITY HUB) ----------------
  if (pathname === '/api/events' && method === 'GET') {
    const viewer = await getCurrentUser();
    const category = cleanStr(params.get('category'), 60);
    let events = await db.events.orderBy('startAt').toArray();
    if (category && category !== 'All') events = events.filter((e) => e.category === category);

    const [users, participants] = await Promise.all([userMap(), db.eventParticipants.toArray()]);

    return {
      events: events.map((ev) => {
        const evParts = participants.filter((p) => p.eventId === ev._id);
        const myPart = viewer ? evParts.find((p) => p.userId === viewer._id) : null;
        const org = users.get(ev.organizerId);
        return {
          ...ev,
          organizerId: { fullName: org?.fullName || 'Neighbour', role: org?.role || 'Resident' },
          joinedByMe: Boolean(myPart),
          myReminderEnabled: Boolean(myPart?.reminderEnabled),
          participants: evParts.map((p) => {
            const pu = users.get(p.userId);
            return { _id: p.userId, fullName: pu?.fullName || 'Neighbour', avatarUrl: pu?.avatarUrl };
          }),
        };
      }),
    } as T;
  }

  if (pathname === '/api/events' && method === 'POST') {
    const user = await requireUser();
    const title = cleanStr(body.title, 160);
    const description = cleanStr(body.description, 2500);
    const category = cleanStr(body.category, 60) || 'Meetup';
    const location = cleanStr(body.location, 180);
    const startAtDate = new Date(String(body.startAt || ''));
    const maxParticipants = Math.min(500, Math.max(2, Number(body.maxParticipants) || 40));

    if (!title || !description || !location || Number.isNaN(startAtDate.getTime())) {
      throw new Error('Title, description, location, and valid start date are required.');
    }

    const event = {
      _id: createId(),
      title,
      description,
      category,
      location,
      neighbourhood: user.neighbourhood,
      societyId: user.societyId || null,
      startAt: startAtDate.toISOString(),
      maxParticipants,
      organizerId: user._id,
      participantsCount: 1,
      createdAt: new Date().toISOString(),
    };
    await db.events.add(event);
    await db.eventParticipants.add({
      _id: createId(),
      eventId: event._id,
      userId: user._id,
      reminderEnabled: true,
      createdAt: new Date().toISOString(),
    });
    return { event } as T;
  }

  const eventRsvpMatch = pathname.match(/^\/api\/events\/([^/]+)\/rsvp$/);
  if (eventRsvpMatch && method === 'POST') {
    const user = await requireUser();
    const id = eventRsvpMatch[1];
    const event = await db.events.get(id);
    if (!event) throw new Error('Event not found');

    const existing = await db.eventParticipants.where('[eventId+userId]').equals([id, user._id]).first();
    let joined = false;
    let nextCount = event.participantsCount;
    if (existing) {
      await db.eventParticipants.delete(existing._id);
      nextCount = Math.max(0, event.participantsCount - 1);
    } else {
      if (event.participantsCount >= event.maxParticipants) {
        throw new Error('This event has reached full capacity.');
      }
      await db.eventParticipants.add({
        _id: createId(),
        eventId: id,
        userId: user._id,
        reminderEnabled: true,
        createdAt: new Date().toISOString(),
      });
      nextCount = event.participantsCount + 1;
      joined = true;
      await createNotification(
        user._id,
        'event',
        'Event Reminder Scheduled',
        `You joined "${event.title}" on ${new Date(event.startAt).toLocaleDateString()}.`,
        'events'
      );
    }
    await db.events.update(id, { participantsCount: nextCount });
    return { joined, participantsCount: nextCount } as T;
  }

  const eventRemindMatch = pathname.match(/^\/api\/events\/([^/]+)\/remind$/);
  if (eventRemindMatch && method === 'POST') {
    const user = await requireUser();
    const id = eventRemindMatch[1];
    const part = await db.eventParticipants.where('[eventId+userId]').equals([id, user._id]).first();
    if (!part) throw new Error('Join the event first to toggle reminders.');
    const next = !part.reminderEnabled;
    await db.eventParticipants.update(part._id, { reminderEnabled: next });
    return { reminderEnabled: next } as T;
  }

  // ---------------- LOCAL SERVICES MARKETPLACE ----------------
  if (pathname === '/api/services' && method === 'GET') {
    const category = cleanStr(params.get('category'), 60);
    const q = cleanStr(params.get('q'), 120).toLowerCase();
    const availableOnly = params.get('availableOnly') === 'true';

    let services = await db.serviceProviders.toArray();
    if (category && category !== 'All') services = services.filter((s) => s.category === category);
    if (availableOnly) services = services.filter((s) => s.isAvailableNow);
    if (q) {
      services = services.filter((s) =>
        `${s.businessName} ${s.description} ${s.neighbourhood} ${s.category}`.toLowerCase().includes(q)
      );
    }
    services.sort((a, b) => Number(b.isVerified) - Number(a.isVerified) || b.ratingAvg - a.ratingAvg);

    const [users, reviews] = await Promise.all([userMap(), db.reviews.where('targetType').equals('Service').toArray()]);
    reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      services: services.map((s) => ({
        ...s,
        reviews: reviews
          .filter((r) => r.targetId === s._id)
          .map((r) => ({ ...r, authorId: { fullName: users.get(r.authorId)?.fullName || 'Neighbour' } })),
      })),
    } as T;
  }

  if (pathname === '/api/services' && method === 'POST') {
    const user = await requireUser();
    const businessName = cleanStr(body.businessName, 140);
    const category = cleanStr(body.category, 60);
    const description = cleanStr(body.description, 1500);
    const phone = cleanStr(body.phone, 30);
    if (!businessName || !category || !description || !phone) {
      throw new Error('Service name, category, description, and contact phone are required.');
    }
    const service = {
      _id: createId(),
      userId: user._id,
      businessName,
      category,
      description,
      neighbourhood: cleanStr(body.neighbourhood, 120) || user.neighbourhood,
      hourlyRate: cleanStr(body.hourlyRate, 80) || '₹350 visit charge',
      availability: cleanStr(body.availability, 120) || 'Mon–Sun · 8:00 AM – 8:00 PM',
      isAvailableNow: true,
      phone,
      isVerified: user.verificationStatus === 'verified',
      ratingAvg: 0,
      reviewsCount: 0,
      createdAt: new Date().toISOString(),
    };
    await db.serviceProviders.add(service);
    return { service } as T;
  }

  const srvRevMatch = pathname.match(/^\/api\/services\/([^/]+)\/reviews$/);
  if (srvRevMatch && method === 'POST') {
    const user = await requireUser();
    const id = srvRevMatch[1];
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    const comment = cleanStr(body.comment, 800);
    if (!comment) throw new Error('Valid rating and review comment are required.');
    const srv = await db.serviceProviders.get(id);
    if (!srv) throw new Error('Service provider not found');

    await db.reviews.add({
      _id: createId(),
      targetType: 'Service',
      targetId: id,
      authorId: user._id,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    });
    const all = await db.reviews.where('targetId').equals(id).toArray();
    const avg = Number((all.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, all.length)).toFixed(1));
    await db.serviceProviders.update(id, { ratingAvg: avg, reviewsCount: all.length });
    return { ratingAvg: avg, reviewsCount: all.length } as T;
  }

  // ---------------- NEW IN YOUR AREA (BUSINESSES + LEAFLET MAP) ----------------
  if (pathname === '/api/businesses' && method === 'GET') {
    const category = cleanStr(params.get('category'), 60);
    const onlyNew = params.get('onlyNew') === 'true';
    let businesses = await db.businesses.toArray();
    if (category && category !== 'All') businesses = businesses.filter((b) => b.category === category);
    if (onlyNew) businesses = businesses.filter((b) => b.isNewInArea);
    businesses.sort((a, b) => Number(b.isNewInArea) - Number(a.isNewInArea) || b.createdAt.localeCompare(a.createdAt));
    return { businesses } as T;
  }

  if (pathname === '/api/businesses' && method === 'POST') {
    const user = await requireUser();
    const name = cleanStr(body.name, 140);
    const category = cleanStr(body.category, 60);
    const description = cleanStr(body.description, 1500);
    const address = cleanStr(body.address, 200);
    if (!name || !category || !description || !address) {
      throw new Error('Business name, category, description, and address are required.');
    }

    const latInput = Number(body.lat);
    const lngInput = Number(body.lng);
    const lat = Number.isFinite(latInput) && latInput !== 0 ? latInput : 12.9716 + (Math.random() - 0.5) * 0.006;
    const lng = Number.isFinite(lngInput) && lngInput !== 0 ? lngInput : 77.6412 + (Math.random() - 0.5) * 0.006;

    const business = {
      _id: createId(),
      ownerId: user._id,
      name,
      category,
      description,
      address,
      neighbourhood: cleanStr(body.neighbourhood, 120) || user.neighbourhood,
      lat,
      lng,
      isNewInArea: body.isNewInArea !== false,
      openHours: cleanStr(body.openHours, 100) || '8:00 AM – 9:30 PM',
      phone: cleanStr(body.phone, 30),
      isVerified: user.verificationStatus === 'verified',
      ratingAvg: 0,
      reviewsCount: 0,
      createdAt: new Date().toISOString(),
    };
    await db.businesses.add(business);
    return { business } as T;
  }

  const bizVerifyMatch = pathname.match(/^\/api\/businesses\/([^/]+)\/verify$/);
  if (bizVerifyMatch && method === 'PATCH') {
    const user = await requireUser();
    requireAdminRole(user);
    const id = bizVerifyMatch[1];
    const biz = await db.businesses.get(id);
    if (!biz) throw new Error('Business not found');
    const nextVerified = typeof body.isVerified === 'boolean' ? body.isVerified : !biz.isVerified;
    await db.businesses.update(id, { isVerified: nextVerified });
    await logAudit(user._id, nextVerified ? 'VERIFY_BUSINESS' : 'UNVERIFY_BUSINESS', 'Business', id, biz.name);
    return { business: await db.businesses.get(id) } as T;
  }

  const bizDelMatch = pathname.match(/^\/api\/businesses\/([^/]+)$/);
  if (bizDelMatch && method === 'DELETE') {
    const user = await requireUser();
    requireAdminRole(user);
    const id = bizDelMatch[1];
    await db.businesses.delete(id);
    await logAudit(user._id, 'DELETE_BUSINESS', 'Business', id, 'Removed business listing');
    return { ok: true } as T;
  }

  // ---------------- LOCAL JOBS ----------------
  if (pathname === '/api/jobs' && method === 'GET') {
    const viewer = await getCurrentUser();
    const category = cleanStr(params.get('category'), 60);
    let jobs = await db.jobs.orderBy('createdAt').reverse().toArray();
    if (category && category !== 'All') jobs = jobs.filter((j) => j.category === category);

    const myApps = viewer ? await db.jobApplications.where('applicantId').equals(viewer._id).toArray() : [];
    const myAppMap = new Map(myApps.map((a) => [a.jobId, a]));

    return {
      jobs: jobs.map((j) => ({ ...j, myApplication: myAppMap.get(j._id) || null })),
    } as T;
  }

  if (pathname === '/api/jobs' && method === 'POST') {
    const user = await requireUser();
    const title = cleanStr(body.title, 140);
    const companyName = cleanStr(body.companyName, 140);
    const category = cleanStr(body.category, 60) || 'Retail & Store';
    const description = cleanStr(body.description, 2500);
    const jobType = cleanStr(body.jobType, 40) || 'Full-Time';
    const payRange = cleanStr(body.payRange, 100);
    const location = cleanStr(body.location, 160);
    if (!title || !companyName || !description || !payRange || !location) {
      throw new Error('All job fields are required.');
    }
    const job = {
      _id: createId(),
      employerId: user._id,
      title,
      companyName,
      category,
      description,
      jobType,
      payRange,
      neighbourhood: user.neighbourhood,
      location,
      status: 'Open' as const,
      applicationsCount: 0,
      createdAt: new Date().toISOString(),
    };
    await db.jobs.add(job);
    return { job } as T;
  }

  const jobApplyMatch = pathname.match(/^\/api\/jobs\/([^/]+)\/apply$/);
  if (jobApplyMatch && method === 'POST') {
    const user = await requireUser();
    const id = jobApplyMatch[1];
    const coverNote = cleanStr(body.coverNote, 1200);
    const contactPhone = cleanStr(body.contactPhone, 30);
    if (!coverNote || !contactPhone) throw new Error('Cover note and phone number are required.');

    const job = await db.jobs.get(id);
    if (!job || job.status !== 'Open') throw new Error('This job vacancy is no longer open.');
    const existing = await db.jobApplications.where('[jobId+applicantId]').equals([id, user._id]).first();
    if (existing) throw new Error('You have already applied to this vacancy.');

    const application = {
      _id: createId(),
      jobId: id,
      applicantId: user._id,
      coverNote,
      contactPhone,
      status: 'Submitted',
      createdAt: new Date().toISOString(),
    };
    await db.jobApplications.add(application);
    await db.jobs.update(id, { applicationsCount: job.applicationsCount + 1 });
    await createNotification(job.employerId, 'society', 'New Local Job Application', `${user.fullName} applied for ${job.title}.`, 'jobs');
    return { application } as T;
  }

  const jobAppsMatch = pathname.match(/^\/api\/jobs\/([^/]+)\/applications$/);
  if (jobAppsMatch && method === 'GET') {
    const user = await requireUser();
    const id = jobAppsMatch[1];
    const job = await db.jobs.get(id);
    if (!job) throw new Error('Job not found');
    if (job.employerId !== user._id && user.role !== 'Platform Administrator') {
      throw new Error('Only the employer can view applicant details.');
    }
    const [apps, users] = await Promise.all([db.jobApplications.where('jobId').equals(id).toArray(), userMap()]);
    return {
      applications: apps.map((a) => {
        const u = users.get(a.applicantId);
        return {
          ...a,
          applicantId: { fullName: u?.fullName || 'Applicant', email: u?.email || '', neighbourhood: u?.neighbourhood },
        };
      }),
    } as T;
  }

  const jobStatusMatch = pathname.match(/^\/api\/jobs\/([^/]+)\/status$/);
  if (jobStatusMatch && method === 'PATCH') {
    const user = await requireUser();
    const id = jobStatusMatch[1];
    const status = ['Open', 'Closed'].includes(String(body.status)) ? (body.status as 'Open' | 'Closed') : null;
    if (!status) throw new Error('Valid status required');
    const job = await db.jobs.get(id);
    if (!job) throw new Error('Job not found');
    if (job.employerId !== user._id && user.role !== 'Platform Administrator') {
      throw new Error('Only the employer can update job status.');
    }
    await db.jobs.update(id, { status });
    return { job: await db.jobs.get(id) } as T;
  }

  // ---------------- BUY & SELL MARKETPLACE ----------------
  if (pathname === '/api/products' && method === 'GET') {
    const viewer = await getCurrentUser();
    const category = cleanStr(params.get('category'), 60);
    const q = cleanStr(params.get('q'), 120).toLowerCase();

    let products = await db.products.orderBy('createdAt').reverse().toArray();
    if (category && category !== 'All') products = products.filter((p) => p.category === category);
    if (q) products = products.filter((p) => `${p.title} ${p.description}`.toLowerCase().includes(q));

    const [users, saved] = await Promise.all([
      userMap(),
      viewer ? db.savedItems.where('userId').equals(viewer._id).toArray() : Promise.resolve([]),
    ]);
    const savedSet = new Set(saved.filter((s) => s.itemType === 'Product').map((s) => s.itemId));

    return {
      products: products.map((p) => {
        const seller = users.get(p.sellerId);
        return {
          ...p,
          savedByMe: savedSet.has(p._id),
          sellerId: {
            _id: seller?._id || p.sellerId,
            fullName: seller?.fullName || 'Resident',
            verificationStatus: seller?.verificationStatus || 'unverified',
            neighbourhood: seller?.neighbourhood || p.neighbourhood,
            flatNumber: seller?.flatNumber,
          },
        };
      }),
    } as T;
  }

  if (pathname === '/api/products' && method === 'POST') {
    const user = await requireUser();
    const title = cleanStr(body.title, 140);
    const description = cleanStr(body.description, 2000);
    const price = Math.max(0, Number(body.price) || 0);
    const category = cleanStr(body.category, 60) || 'Other';
    const condition = cleanStr(body.condition, 40) || 'Good';
    const imageUrl = cleanImageUrl(body.imageUrl);
    const contactNote = cleanStr(body.contactNote, 200) || 'Pickup from society gate';
    if (!title || !description) throw new Error('Product title and description are required.');

    const product = {
      _id: createId(),
      sellerId: user._id,
      title,
      description,
      price,
      category,
      condition,
      imageUrl: imageUrl || undefined,
      neighbourhood: user.neighbourhood,
      status: 'Available' as const,
      contactNote,
      createdAt: new Date().toISOString(),
    };
    await db.products.add(product);
    return {
      product: {
        ...product,
        savedByMe: false,
        sellerId: {
          _id: user._id,
          fullName: user.fullName,
          verificationStatus: user.verificationStatus,
          neighbourhood: user.neighbourhood,
          flatNumber: user.flatNumber,
        },
      },
    } as T;
  }

  const prodMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
  if (prodMatch && method === 'PATCH') {
    const user = await requireUser();
    const id = prodMatch[1];
    const prod = await db.products.get(id);
    if (!prod) throw new Error('Listing not found');
    if (prod.sellerId !== user._id && user.role !== 'Platform Administrator') {
      throw new Error('You can only edit your own listings.');
    }
    const patch: Partial<typeof prod> = {};
    if (typeof body.status === 'string' && ['Available', 'Reserved', 'Sold'].includes(body.status)) {
      patch.status = body.status as 'Available' | 'Reserved' | 'Sold';
    }
    if (typeof body.price === 'number' && body.price >= 0) patch.price = body.price;
    if (typeof body.title === 'string' && body.title.trim()) patch.title = cleanStr(body.title, 140);
    await db.products.update(id, patch);
    return { product: await db.products.get(id) } as T;
  }

  if (prodMatch && method === 'DELETE') {
    const user = await requireUser();
    const id = prodMatch[1];
    const prod = await db.products.get(id);
    if (!prod) throw new Error('Listing not found');
    if (prod.sellerId !== user._id && user.role !== 'Platform Administrator') {
      throw new Error('You can only delete your own listings.');
    }
    await db.products.delete(id);
    await db.savedItems.where('itemId').equals(id).delete();
    return { ok: true } as T;
  }

  if (pathname === '/api/saved' && method === 'POST') {
    const user = await requireUser();
    const itemType = cleanStr(body.itemType, 40) as 'Product' | 'Post' | 'Event' | 'Service' | 'Job';
    const itemId = cleanStr(body.itemId, 80);
    if (!itemId || !['Product', 'Post', 'Event', 'Service', 'Job'].includes(itemType)) {
      throw new Error('Invalid item reference');
    }
    const existing = await db.savedItems.where('[userId+itemType+itemId]').equals([user._id, itemType, itemId]).first();
    if (existing) {
      await db.savedItems.delete(existing._id);
      return { saved: false } as T;
    }
    await db.savedItems.add({ _id: createId(), userId: user._id, itemType, itemId, createdAt: new Date().toISOString() });
    return { saved: true } as T;
  }

  if (pathname === '/api/saved' && method === 'GET') {
    const user = await requireUser();
    const items = await db.savedItems.where('userId').equals(user._id).toArray();
    const prodIds = items.filter((i) => i.itemType === 'Product').map((i) => i.itemId);
    const postIds = items.filter((i) => i.itemType === 'Post').map((i) => i.itemId);
    const [products, posts] = await Promise.all([
      prodIds.length ? db.products.bulkGet(prodIds) : Promise.resolve([]),
      postIds.length ? db.posts.bulkGet(postIds) : Promise.resolve([]),
    ]);
    return {
      products: products.filter(Boolean),
      posts: posts.filter(Boolean),
    } as T;
  }

  // ---------------- COMMUNITY HELP ----------------
  if (pathname === '/api/help-requests' && method === 'GET') {
    const viewer = await getCurrentUser();
    const type = cleanStr(params.get('type'), 60);
    let list = await db.helpRequests.orderBy('createdAt').reverse().toArray();
    if (type && type !== 'All') list = list.filter((h) => h.type === type);

    const users = await userMap();
    const isVerifiedViewer =
      viewer &&
      (viewer.verificationStatus === 'verified' ||
        ['Society Administrator', 'Platform Administrator'].includes(viewer.role));

    return {
      helpRequests: list.map((hr) => {
        const reqUser = users.get(hr.requesterId);
        const isOwner = viewer && hr.requesterId === viewer._id;
        const canViewContact = !hr.restrictContactToVerified || isVerifiedViewer || isOwner;
        return {
          ...hr,
          requesterId: {
            _id: reqUser?._id || hr.requesterId,
            fullName: reqUser?.fullName || 'Resident',
            verificationStatus: reqUser?.verificationStatus || 'unverified',
          },
          helpers: hr.helpers.map((h) => ({
            ...h,
            userId: { fullName: users.get(h.userId)?.fullName || 'Resident' },
          })),
          contactInfo: canViewContact ? hr.contactInfo : 'Protected · Verify your resident profile to view contact info',
          contactMasked: !canViewContact,
        };
      }),
    } as T;
  }

  if (pathname === '/api/help-requests' && method === 'POST') {
    const user = await requireUser();
    const type = cleanStr(body.type, 60);
    const title = cleanStr(body.title, 160);
    const description = cleanStr(body.description, 2000);
    const urgency = ['Normal', 'High', 'Critical'].includes(String(body.urgency)) ? String(body.urgency) : 'High';
    const contactInfo = cleanStr(body.contactInfo, 200);
    const restrictContactToVerified = body.restrictContactToVerified !== false;
    if (!type || !title || !description || !contactInfo) throw new Error('All help request details are required.');

    const helpRequest = {
      _id: createId(),
      requesterId: user._id,
      type,
      title,
      description,
      urgency,
      neighbourhood: user.neighbourhood,
      contactInfo,
      restrictContactToVerified,
      status: 'Open' as const,
      helpers: [],
      createdAt: new Date().toISOString(),
    };
    await db.helpRequests.add(helpRequest);
    return { helpRequest } as T;
  }

  const helpOfferMatch = pathname.match(/^\/api\/help-requests\/([^/]+)\/offer$/);
  if (helpOfferMatch && method === 'POST') {
    const user = await requireUser();
    const id = helpOfferMatch[1];
    const hr = await db.helpRequests.get(id);
    if (!hr) throw new Error('Help request not found');
    const note = cleanStr(body.note, 500) || 'Available to assist nearby.';
    const nextHelpers = [...hr.helpers, { userId: user._id, note, createdAt: new Date().toISOString() }];
    const nextStatus = hr.status === 'Open' ? 'In Progress' : hr.status;
    await db.helpRequests.update(id, { helpers: nextHelpers, status: nextStatus });
    await createNotification(hr.requesterId, 'help', 'Neighbour Offered Help', `${user.fullName} offered to help with "${hr.title}".`, 'help');
    return { helpRequest: await db.helpRequests.get(id) } as T;
  }

  const helpStatusMatch = pathname.match(/^\/api\/help-requests\/([^/]+)\/status$/);
  if (helpStatusMatch && method === 'PATCH') {
    const user = await requireUser();
    const id = helpStatusMatch[1];
    const status = ['Open', 'In Progress', 'Fulfilled'].includes(String(body.status))
      ? (body.status as 'Open' | 'In Progress' | 'Fulfilled')
      : null;
    if (!status) throw new Error('Valid status required');
    const hr = await db.helpRequests.get(id);
    if (!hr) throw new Error('Help request not found');
    if (hr.requesterId !== user._id && user.role !== 'Platform Administrator') {
      throw new Error('Only the requester can update this request status.');
    }
    await db.helpRequests.update(id, { status });
    return { helpRequest: await db.helpRequests.get(id) } as T;
  }

  // ---------------- EMERGENCY CENTER ----------------
  if (pathname === '/api/emergency' && method === 'GET') {
    const viewer = await getCurrentUser();
    const verifiedHelplines = [
      { label: 'National Emergency Helpline (All-in-One)', number: '112', category: 'Unified Emergency', verified: true },
      { label: 'Police Control Room', number: '100', category: 'Police', verified: true },
      { label: 'Ambulance / Medical Emergency', number: '108', category: 'Medical', verified: true },
      { label: 'Fire & Rescue Services', number: '101', category: 'Fire', verified: true },
      { label: 'Women Helpline', number: '1091', category: 'Safety', verified: true },
      { label: 'Senior Citizen Helpline', number: '14567', category: 'Elder Care', verified: true },
    ];
    const personalContacts = viewer
      ? (await db.emergencyContacts.where('userId').equals(viewer._id).toArray()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        )
      : [];
    return { verifiedHelplines, personalContacts } as T;
  }

  if (pathname === '/api/emergency/contacts' && method === 'POST') {
    const user = await requireUser();
    const name = cleanStr(body.name, 100);
    const relation = cleanStr(body.relation, 80);
    const phone = cleanStr(body.phone, 30);
    if (!name || !relation || !phone) throw new Error('Contact name, relation, and phone number are required.');
    const contact = { _id: createId(), userId: user._id, name, relation, phone, createdAt: new Date().toISOString() };
    await db.emergencyContacts.add(contact);
    return { contact } as T;
  }

  const emerDelMatch = pathname.match(/^\/api\/emergency\/contacts\/([^/]+)$/);
  if (emerDelMatch && method === 'DELETE') {
    const user = await requireUser();
    const contact = await db.emergencyContacts.get(emerDelMatch[1]);
    if (contact && contact.userId === user._id) await db.emergencyContacts.delete(contact._id);
    return { ok: true } as T;
  }

  // ---------------- COMMUNITY POLLS ----------------
  if (pathname === '/api/polls' && method === 'GET') {
    const viewer = await getCurrentUser();
    const [polls, users, myVotes] = await Promise.all([
      db.polls.orderBy('createdAt').reverse().toArray(),
      userMap(),
      viewer ? db.pollVotes.where('userId').equals(viewer._id).toArray() : Promise.resolve([]),
    ]);
    const voteMap = new Map(myVotes.map((v) => [v.pollId, v.optionId]));
    return {
      polls: polls.map((p) => ({
        ...p,
        creatorId: { fullName: users.get(p.creatorId)?.fullName || 'Resident' },
        myVoteOptionId: voteMap.get(p._id) || null,
        isExpired: new Date(p.closesAt).getTime() < Date.now() || p.isClosed,
      })),
    } as T;
  }

  if (pathname === '/api/polls' && method === 'POST') {
    const user = await requireUser();
    const question = cleanStr(body.question, 240);
    const rawOptions = Array.isArray(body.options) ? body.options : [];
    const closesAt = new Date(String(body.closesAt || Date.now() + 7 * 86400000)).toISOString();
    const options = rawOptions
      .map((opt, idx) => ({ id: `opt_${idx + 1}`, label: cleanStr(opt, 120), votesCount: 0 }))
      .filter((o) => Boolean(o.label));
    if (!question || options.length < 2) throw new Error('Poll question and at least 2 options are required.');

    const poll = {
      _id: createId(),
      creatorId: user._id,
      neighbourhood: user.neighbourhood,
      question,
      options,
      closesAt,
      isClosed: false,
      totalVotes: 0,
      createdAt: new Date().toISOString(),
    };
    await db.polls.add(poll);
    return { poll } as T;
  }

  const pollVoteMatch = pathname.match(/^\/api\/polls\/([^/]+)\/vote$/);
  if (pollVoteMatch && method === 'POST') {
    const user = await requireUser();
    const id = pollVoteMatch[1];
    const optionId = cleanStr(body.optionId, 40);
    const poll = await db.polls.get(id);
    if (!poll) throw new Error('Poll not found');
    if (poll.isClosed || new Date(poll.closesAt).getTime() < Date.now()) {
      throw new Error('This poll is already closed.');
    }
    const existing = await db.pollVotes.where('[pollId+userId]').equals([id, user._id]).first();
    if (existing) throw new Error('You have already voted in this poll.');

    const updatedOptions = poll.options.map((o) =>
      o.id === optionId ? { ...o, votesCount: o.votesCount + 1 } : o
    );
    if (!poll.options.some((o) => o.id === optionId)) throw new Error('Invalid poll option.');

    await db.pollVotes.add({ _id: createId(), pollId: id, userId: user._id, optionId, createdAt: new Date().toISOString() });
    await db.polls.update(id, { options: updatedOptions, totalVotes: poll.totalVotes + 1 });
    return { poll: await db.polls.get(id), myVoteOptionId: optionId } as T;
  }

  // ---------------- COMPLAINT TRACKER ----------------
  if (pathname === '/api/complaints' && method === 'GET') {
    const user = await requireUser();
    const isAdmin = ['Platform Administrator', 'Society Administrator'].includes(user.role);
    let complaints = await db.complaints.orderBy('createdAt').reverse().toArray();
    if (!isAdmin) complaints = complaints.filter((c) => c.authorId === user._id);

    const [users, updates] = await Promise.all([userMap(), db.complaintUpdates.orderBy('createdAt').toArray()]);
    return {
      complaints: complaints.map((c) => {
        const author = users.get(c.authorId);
        return {
          ...c,
          authorId: { fullName: author?.fullName || 'Resident', flatNumber: author?.flatNumber },
          history: updates
            .filter((u) => u.complaintId === c._id)
            .map((u) => {
              const uu = users.get(u.updatedBy);
              return { ...u, updatedBy: { fullName: uu?.fullName || 'Admin', role: uu?.role || 'Resident' } };
            }),
        };
      }),
    } as T;
  }

  if (pathname === '/api/complaints' && method === 'POST') {
    const user = await requireUser();
    const category = cleanStr(body.category, 80);
    const title = cleanStr(body.title, 180);
    const description = cleanStr(body.description, 2500);
    const imageUrl = cleanImageUrl(body.imageUrl);
    if (!category || !title || !description) throw new Error('Category, title, and description are required.');

    const trackingCode = `NXH-CMP-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    const complaint = {
      _id: createId(),
      trackingCode,
      authorId: user._id,
      neighbourhood: user.neighbourhood,
      societyId: user.societyId || null,
      category,
      title,
      description,
      imageUrl: imageUrl || undefined,
      status: 'Submitted',
      createdAt: now,
    };
    await db.complaints.add(complaint);
    await db.complaintUpdates.add({
      _id: createId(),
      complaintId: complaint._id,
      updatedBy: user._id,
      status: 'Submitted',
      note: 'Complaint logged by resident.',
      createdAt: now,
    });
    return { complaint } as T;
  }

  const cmpStatusMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/status$/);
  if (cmpStatusMatch && method === 'PATCH') {
    const user = await requireUser();
    requireAdminRole(user);
    const id = cmpStatusMatch[1];
    const status = cleanStr(body.status, 40);
    const note = cleanStr(body.note, 800) || `Status updated to ${status}`;
    const valid = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];
    if (!valid.includes(status)) throw new Error('Valid complaint status is required.');

    const complaint = await db.complaints.get(id);
    if (!complaint) throw new Error('Complaint not found');

    await db.complaints.update(id, { status });
    await db.complaintUpdates.add({
      _id: createId(),
      complaintId: id,
      updatedBy: user._id,
      status,
      note,
      createdAt: new Date().toISOString(),
    });
    await createNotification(complaint.authorId, 'complaint', `Complaint ${complaint.trackingCode} Updated`, `${status}: ${note}`, 'complaints');
    return { complaint: await db.complaints.get(id) } as T;
  }

  // ---------------- CARPOOL ----------------
  if (pathname === '/api/carpool' && method === 'GET') {
    const viewer = await getCurrentUser();
    const q = cleanStr(params.get('q'), 120).toLowerCase();
    let rides = await db.carpoolRides.orderBy('departureAt').filter((r) => r.status === 'Active').toArray();
    if (q) rides = rides.filter((r) => `${r.origin} ${r.destination}`.toLowerCase().includes(q));

    const [users, requests] = await Promise.all([userMap(), db.rideRequests.toArray()]);

    return {
      rides: rides.map((r) => {
        const driver = users.get(r.driverId);
        const isDriver = Boolean(viewer && r.driverId === viewer._id);
        const rideReqs = requests
          .filter((rr) => rr.rideId === r._id)
          .map((rr) => {
            const p = users.get(rr.passengerId);
            return {
              ...rr,
              passengerId: {
                _id: rr.passengerId,
                fullName: p?.fullName || 'Resident',
                verificationStatus: p?.verificationStatus || 'unverified',
              },
            };
          });
        const myReq = viewer ? rideReqs.find((rr) => rr.passengerId._id === viewer._id) || null : null;
        const isApproved = myReq?.status === 'Approved';

        return {
          ...r,
          driverId: {
            _id: driver?._id || r.driverId,
            fullName: driver?.fullName || 'Resident',
            verificationStatus: driver?.verificationStatus || 'unverified',
            phone: isDriver || isApproved ? driver?.phone || 'On profile' : 'Shared after ride request approval',
          },
          myRequest: myReq,
          requests: isDriver ? rideReqs : [],
        };
      }),
    } as T;
  }

  if (pathname === '/api/carpool' && method === 'POST') {
    const user = await requireUser();
    const origin = cleanStr(body.origin, 160);
    const destination = cleanStr(body.destination, 160);
    const depDate = new Date(String(body.departureAt || ''));
    const seatsTotal = Math.min(6, Math.max(1, Number(body.seatsTotal) || 3));
    if (!origin || !destination || Number.isNaN(depDate.getTime())) {
      throw new Error('Origin, destination, and departure time are required.');
    }
    const ride = {
      _id: createId(),
      driverId: user._id,
      origin,
      destination,
      departureAt: depDate.toISOString(),
      seatsTotal,
      seatsAvailable: seatsTotal,
      vehicleInfo: cleanStr(body.vehicleInfo, 100) || 'Sedan',
      fareShare: cleanStr(body.fareShare, 80) || '₹70 fuel share',
      neighbourhood: user.neighbourhood,
      status: 'Active' as const,
      createdAt: new Date().toISOString(),
    };
    await db.carpoolRides.add(ride);
    return { ride } as T;
  }

  const rideReqMatch = pathname.match(/^\/api\/carpool\/([^/]+)\/request$/);
  if (rideReqMatch && method === 'POST') {
    const user = await requireUser();
    const id = rideReqMatch[1];
    const ride = await db.carpoolRides.get(id);
    if (!ride || ride.status !== 'Active') throw new Error('Ride is not active.');
    if (ride.driverId === user._id) throw new Error('You cannot request a seat on your own ride.');
    const seatsRequested = Math.min(4, Math.max(1, Number(body.seatsRequested) || 1));
    if (ride.seatsAvailable < seatsRequested) throw new Error('Not enough seats remaining.');

    const existing = await db.rideRequests.where('[rideId+passengerId]').equals([id, user._id]).first();
    if (existing) throw new Error('Seat request already sent.');

    const request = {
      _id: createId(),
      rideId: id,
      passengerId: user._id,
      seatsRequested,
      message: cleanStr(body.message, 400),
      status: 'Pending' as const,
      createdAt: new Date().toISOString(),
    };
    await db.rideRequests.add(request);
    await createNotification(ride.driverId, 'carpool', 'New Carpool Seat Request', `${user.fullName} requested ${seatsRequested} seat(s) to ${ride.destination}.`, 'carpool');
    return { request } as T;
  }

  const rideDecMatch = pathname.match(/^\/api\/carpool\/([^/]+)\/requests\/([^/]+)$/);
  if (rideDecMatch && method === 'PATCH') {
    const user = await requireUser();
    const [, rideId, reqId] = rideDecMatch;
    const status = ['Approved', 'Declined'].includes(String(body.status)) ? (body.status as 'Approved' | 'Declined') : null;
    if (!status) throw new Error('Invalid decision');
    const ride = await db.carpoolRides.get(rideId);
    if (!ride || ride.driverId !== user._id) throw new Error('Only the ride publisher can manage requests.');
    const rideReq = await db.rideRequests.get(reqId);
    if (!rideReq || rideReq.rideId !== rideId) throw new Error('Request not found');

    let nextSeats = ride.seatsAvailable;
    if (status === 'Approved' && rideReq.status !== 'Approved') {
      if (ride.seatsAvailable < rideReq.seatsRequested) throw new Error('Not enough available seats.');
      nextSeats = ride.seatsAvailable - rideReq.seatsRequested;
      await db.carpoolRides.update(rideId, { seatsAvailable: nextSeats });
    }
    await db.rideRequests.update(reqId, { status });
    await createNotification(rideReq.passengerId, 'carpool', `Carpool Request ${status}`, `Your seat request to ${ride.destination} was ${status.toLowerCase()}.`, 'carpool');
    return { request: await db.rideRequests.get(reqId), seatsAvailable: nextSeats } as T;
  }

  // ---------------- PET COMMUNITY ----------------
  if (pathname === '/api/pets' && method === 'GET') {
    const postType = cleanStr(params.get('postType'), 40);
    let pets = await db.pets.orderBy('createdAt').reverse().toArray();
    if (postType && postType !== 'All') pets = pets.filter((p) => p.postType === postType);
    const users = await userMap();
    return {
      pets: pets.map((p) => {
        const o = users.get(p.ownerId);
        return { ...p, ownerId: { _id: o?._id || p.ownerId, fullName: o?.fullName || 'Resident' } };
      }),
    } as T;
  }

  if (pathname === '/api/pets' && method === 'POST') {
    const user = await requireUser();
    const name = cleanStr(body.name, 80);
    const description = cleanStr(body.description, 1500);
    if (!name || !description) throw new Error('Pet name and description are required.');
    const pet = {
      _id: createId(),
      ownerId: user._id,
      name,
      species: cleanStr(body.species, 40) || 'Dog',
      breed: cleanStr(body.breed, 80),
      age: cleanStr(body.age, 40),
      postType: cleanStr(body.postType, 40) || 'Profile',
      description,
      imageUrl: cleanImageUrl(body.imageUrl) || '/src/assets/images/feature_pet_community_1796055904686.jpg',
      neighbourhood: user.neighbourhood,
      status: 'Active' as const,
      createdAt: new Date().toISOString(),
    };
    await db.pets.add(pet);
    return { pet } as T;
  }

  const petResMatch = pathname.match(/^\/api\/pets\/([^/]+)\/resolve$/);
  if (petResMatch && method === 'PATCH') {
    const user = await requireUser();
    const pet = await db.pets.get(petResMatch[1]);
    if (!pet) throw new Error('Pet entry not found');
    if (pet.ownerId !== user._id && user.role !== 'Platform Administrator') {
      throw new Error('Only the owner can update this pet post.');
    }
    const next = pet.status === 'Active' ? 'Resolved' : 'Active';
    await db.pets.update(pet._id, { status: next });
    return { pet: await db.pets.get(pet._id) } as T;
  }

  // ---------------- NUKKAD NEWS & ALERTS ----------------
  if (pathname === '/api/news' && method === 'GET') {
    const category = cleanStr(params.get('category'), 60);
    const status = cleanStr(params.get('status'), 40);
    let reports = await db.newsReports.orderBy('createdAt').reverse().toArray();
    if (category && category !== 'All') reports = reports.filter((r) => r.category === category);
    if (status && status !== 'All') {
      reports = reports.filter((r) => r.status === status);
    } else {
      reports = reports.filter((r) => r.status !== 'Rejected');
    }
    const users = await userMap();
    return {
      reports: reports.map((r) => {
        const rep = users.get(r.reporterId);
        const ver = r.verifiedBy ? users.get(r.verifiedBy) : null;
        return {
          ...r,
          reporterId: { fullName: rep?.fullName || 'Neighbour', verificationStatus: rep?.verificationStatus || 'unverified' },
          verifiedBy: ver ? { fullName: ver.fullName, role: ver.role } : null,
        };
      }),
    } as T;
  }

  if (pathname === '/api/news' && method === 'POST') {
    const user = await requireUser();
    const title = cleanStr(body.title, 180);
    const summary = cleanStr(body.summary, 400);
    const content = cleanStr(body.content, 3000);
    const category = cleanStr(body.category, 60);
    const locationDetail = cleanStr(body.locationDetail, 160);
    const imageUrl = cleanImageUrl(body.imageUrl);
    if (!title || !summary || !content || !category) {
      throw new Error('Title, summary, category, and report details are required.');
    }

    const recentTitles = (await db.newsReports.orderBy('createdAt').reverse().limit(10).toArray()).map((r) => r.title);
    const aiCheck = screenNukkadReportLocal(title, content, recentTitles);

    const report = {
      _id: createId(),
      reporterId: user._id,
      title,
      summary,
      content,
      category,
      neighbourhood: user.neighbourhood,
      locationDetail,
      imageUrl: imageUrl || undefined,
      status: aiCheck.spamRisk === 'High' ? ('Flagged' as const) : ('Pending Review' as const),
      verifiedBy: null,
      aiAssessment: aiCheck,
      createdAt: new Date().toISOString(),
    };
    await db.newsReports.add(report);
    return { report } as T;
  }

  const newsModMatch = pathname.match(/^\/api\/news\/([^/]+)\/moderate$/);
  if (newsModMatch && method === 'PATCH') {
    const user = await requireUser();
    requireAdminRole(user);
    const id = newsModMatch[1];
    const status = ['Verified', 'Flagged', 'Rejected', 'Pending Review'].includes(String(body.status))
      ? (body.status as 'Verified' | 'Flagged' | 'Rejected' | 'Pending Review')
      : null;
    if (!status) throw new Error('Valid moderation status required.');
    const report = await db.newsReports.get(id);
    if (!report) throw new Error('Report not found');

    const moderationNote = cleanStr(body.moderationNote, 500);
    await db.newsReports.update(id, {
      status,
      moderationNote,
      verifiedBy: status === 'Verified' ? user._id : null,
    });
    await createNotification(report.reporterId, 'nukkad', `NUKKAD Report ${status}`, `"${report.title}" was marked as ${status} by moderators.`, 'nukkad');
    await logAudit(user._id, `NUKKAD_${status.toUpperCase()}`, 'NewsReport', id, moderationNote);
    return { report: await db.newsReports.get(id) } as T;
  }

  // ---------------- NOTIFICATIONS ----------------
  if (pathname === '/api/notifications' && method === 'GET') {
    const user = await requireUser();
    const notifications = (await db.notifications.where('userId').equals(user._id).toArray())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return { notifications, unreadCount } as T;
  }

  if (pathname === '/api/notifications/read-all' && method === 'PATCH') {
    const user = await requireUser();
    await db.notifications.where('userId').equals(user._id).modify({ isRead: true });
    return { ok: true } as T;
  }

  const notifReadMatch = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
  if (notifReadMatch && method === 'PATCH') {
    const user = await requireUser();
    const n = await db.notifications.get(notifReadMatch[1]);
    if (n && n.userId === user._id) await db.notifications.update(n._id, { isRead: true });
    return { ok: true } as T;
  }

  // ---------------- MITRA AI (LOCAL RULE-BASED DEMO ASSISTANT) ----------------
  if (pathname === '/api/ai/conversations' && method === 'GET') {
    const user = await requireUser();
    const conversations = (await db.conversations.where('userId').equals(user._id).toArray()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    return { conversations, geminiConfigured: false } as T;
  }

  if (pathname === '/api/ai/chat' && method === 'POST') {
    const user = await requireUser();
    const message = cleanStr(body.message, 2000);
    if (!message) throw new Error('Please enter a message for MITRA.');
    const convId = typeof body.conversationId === 'string' ? body.conversationId : null;

    let conv = convId ? await db.conversations.get(convId) : undefined;
    if (conv && conv.userId !== user._id) conv = undefined;

    const society = user.societyId ? await db.societies.get(user.societyId) : null;
    const { reply, demoMode } = await runLocalMitraAssistant(toPublicUser(user, society), message);
    const now = new Date().toISOString();

    if (!conv) {
      conv = {
        _id: createId(),
        userId: user._id,
        title: message.slice(0, 60),
        messages: [
          { role: 'user', content: message, demoMode: false, createdAt: now },
          { role: 'assistant', content: reply, demoMode, createdAt: now },
        ],
        createdAt: now,
        updatedAt: now,
      };
      await db.conversations.add(conv);
    } else {
      const nextMsgs = [
        ...conv.messages,
        { role: 'user' as const, content: message, demoMode: false, createdAt: now },
        { role: 'assistant' as const, content: reply, demoMode, createdAt: now },
      ];
      await db.conversations.update(conv._id, { messages: nextMsgs, updatedAt: now });
      conv = (await db.conversations.get(conv._id))!;
    }

    return { conversation: conv, reply, demoMode } as T;
  }

  const convDelMatch = pathname.match(/^\/api\/ai\/conversations\/([^/]+)$/);
  if (convDelMatch && method === 'DELETE') {
    const user = await requireUser();
    const conv = await db.conversations.get(convDelMatch[1]);
    if (conv && conv.userId === user._id) await db.conversations.delete(conv._id);
    return { ok: true } as T;
  }

  // ---------------- ADMIN DASHBOARD ----------------
  if (pathname === '/api/admin/overview' && method === 'GET') {
    const user = await requireUser();
    requireAdminRole(user);

    const [
      allUsers,
      allPosts,
      allBusinesses,
      allProducts,
      allSocieties,
      allReports,
      allNews,
      allComplaints,
      allLogs,
    ] = await Promise.all([
      db.users.orderBy('createdAt').reverse().toArray(),
      db.posts.orderBy('createdAt').reverse().toArray(),
      db.businesses.orderBy('createdAt').reverse().toArray(),
      db.products.count(),
      db.societies.count(),
      db.reports.orderBy('createdAt').reverse().toArray(),
      db.newsReports.toArray(),
      db.complaints.toArray(),
      db.auditLogs.orderBy('createdAt').reverse().limit(30).toArray(),
    ]);

    const uMap = new Map(allUsers.map((u) => [u._id, u]));
    const visiblePosts = allPosts.filter((p) => !p.isHidden);
    const catMap = new Map<string, number>();
    for (const p of visiblePosts) {
      catMap.set(p.category, (catMap.get(p.category) || 0) + 1);
    }

    return {
      metrics: {
        totalUsers: allUsers.length,
        verifiedUsers: allUsers.filter((u) => u.verificationStatus === 'verified').length,
        pendingVerifications: allUsers.filter((u) => u.verificationStatus === 'pending').length,
        totalPosts: visiblePosts.length,
        totalBusinesses: allBusinesses.length,
        totalProducts: allProducts,
        activeSocieties: allSocieties,
        openReports: allReports.filter((r) => r.status === 'Open').length,
        pendingNews: allNews.filter((n) => ['Pending Review', 'Flagged'].includes(n.status)).length,
        openComplaints: allComplaints.filter((c) => ['Submitted', 'Under Review', 'In Progress'].includes(c.status)).length,
      },
      categoryCounts: Array.from(catMap.entries()).map(([_id, count]) => ({ _id, count })),
      users: allUsers.map((u) => toPublicUser(u)),
      businesses: allBusinesses,
      posts: visiblePosts.slice(0, 12).map((p) => ({
        ...p,
        authorName: uMap.get(p.authorId)?.fullName || 'Resident',
      })),
      reports: allReports.map((r) => ({
        ...r,
        reporterId: { fullName: uMap.get(r.reporterId)?.fullName || 'Resident' },
      })),
      auditLogs: allLogs.map((l) => ({
        ...l,
        actorId: { fullName: uMap.get(l.actorId)?.fullName || 'Admin', role: uMap.get(l.actorId)?.role || 'Admin' },
      })),
    } as T;
  }

  const admVerifyMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/verify$/);
  if (admVerifyMatch && method === 'PATCH') {
    const admin = await requireUser();
    requireAdminRole(admin);
    const id = admVerifyMatch[1];
    const status = ['verified', 'rejected'].includes(String(body.status)) ? (body.status as 'verified' | 'rejected') : null;
    if (!status) throw new Error('Valid verification decision required.');

    const target = await db.users.get(id);
    if (!target) throw new Error('User not found');

    await db.users.update(id, { verificationStatus: status, verificationReviewedAt: new Date().toISOString() });
    await createNotification(
      id,
      'verification',
      `Verification ${status === 'verified' ? 'Approved' : 'Declined'}`,
      status === 'verified'
        ? 'Your resident profile is now verified on NEXHOOD.'
        : 'Your verification submission could not be confirmed. Please update your details.',
      'profile'
    );
    await logAudit(admin._id, `VERIFY_${status.toUpperCase()}`, 'User', id, target.email);
    return { user: toPublicUser((await db.users.get(id))!) } as T;
  }

  const admRoleMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/role$/);
  if (admRoleMatch && method === 'PATCH') {
    const admin = await requireUser();
    requireAdminRole(admin, ['Platform Administrator', 'Society Administrator']);
    const id = admRoleMatch[1];
    const role = cleanStr(body.role, 50) as UserRole;
    const validRoles: UserRole[] = [
      'Resident',
      'Local Business',
      'Service Provider',
      'Society Administrator',
      'Platform Administrator',
    ];
    if (!validRoles.includes(role)) throw new Error('Valid role required.');
    await db.users.update(id, { role });
    await logAudit(admin._id, 'UPDATE_ROLE', 'User', id, `Role -> ${role}`);
    return { user: toPublicUser((await db.users.get(id))!) } as T;
  }

  const admRepMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)$/);
  if (admRepMatch && method === 'PATCH') {
    const admin = await requireUser();
    requireAdminRole(admin);
    const id = admRepMatch[1];
    const status = ['Reviewed', 'Dismissed'].includes(String(body.status)) ? (body.status as 'Reviewed' | 'Dismissed') : null;
    const hideContent = body.hideContent === true;
    if (!status) throw new Error('Invalid moderation action');
    const rep = await db.reports.get(id);
    if (!rep) throw new Error('Report not found');

    await db.reports.update(id, { status });
    if (hideContent && rep.targetType === 'Post') {
      await db.posts.update(rep.targetId, { isHidden: true });
    }
    await logAudit(admin._id, 'RESOLVE_REPORT', 'Report', id, `Status: ${status}, hidden: ${hideContent}`);
    return { report: await db.reports.get(id) } as T;
  }

  if (pathname === '/api/admin/backup' && method === 'GET') {
    const admin = await requireUser();
    requireAdminRole(admin);
    const [users, societies, posts, events, complaints, news, businesses, services] = await Promise.all([
      db.users.toArray(),
      db.societies.toArray(),
      db.posts.toArray(),
      db.events.toArray(),
      db.complaints.toArray(),
      db.newsReports.toArray(),
      db.businesses.toArray(),
      db.serviceProviders.toArray(),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      storage: 'IndexedDB (Dexie.js)',
      summary: {
        usersCount: users.length,
        societies: societies.length,
        posts: posts.length,
        events: events.length,
        businesses: businesses.length,
        services: services.length,
      },
      collections: {
        users: users.map((u) => toPublicUser(u)),
        societies,
        posts,
        events,
        complaints,
        news,
        businesses,
        services,
      },
    } as T;
  }

  throw new Error(`Unsupported endpoint: ${method} ${pathname}`);
}
