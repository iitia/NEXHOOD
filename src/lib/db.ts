import Dexie, { type Table } from 'dexie';
import bcrypt from 'bcryptjs';
import type { PageId, User, UserRole, VerificationStatus } from '../types';

export interface DbUser {
  _id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  verificationDocNote?: string;
  verificationReviewedAt?: string | null;
  neighbourhood: string;
  societyId?: string | null;
  flatNumber?: string;
  phone?: string;
  isPhonePublic?: boolean;
  avatarUrl?: string;
  bio?: string;
  isSuspended?: boolean;
  notificationPrefs: {
    comments: boolean;
    events: boolean;
    nukkadAlerts: boolean;
    societyUpdates: boolean;
  };
  privacyPrefs: {
    showFlatNumber: boolean;
    allowCarpoolMessages: boolean;
  };
  createdAt: string;
}

export interface DbSession {
  _id: string;
  userId: string;
  createdAt: string;
}

export interface DbResetToken {
  _id: string;
  email: string;
  token: string;
  expiresAt: string;
}

export interface DbSociety {
  _id: string;
  name: string;
  neighbourhood: string;
  city: string;
  address: string;
  description: string;
  rules: string[];
  maintenanceSchedule: string;
  isPrivate: boolean;
  createdBy: string;
  adminIds: string[];
  memberCount: number;
  createdAt: string;
}

export interface DbSocietyMember {
  _id: string;
  societyId: string;
  userId: string;
  roleInSociety: 'Admin' | 'Member';
  status: 'pending' | 'approved' | 'rejected';
  flatNumber: string;
  createdAt: string;
}

export interface DbSocietyAnnouncement {
  _id: string;
  societyId: string;
  authorId: string;
  title: string;
  content: string;
  type: 'Announcement' | 'Maintenance' | 'Discussion';
  isPinned: boolean;
  createdAt: string;
}

export interface DbPost {
  _id: string;
  authorId: string;
  neighbourhood: string;
  societyId: string | null;
  category: string;
  content: string;
  imageUrl?: string;
  likesCount: number;
  commentsCount: number;
  isHidden: boolean;
  createdAt: string;
}

export interface DbLike {
  _id: string;
  postId: string;
  userId: string;
  createdAt: string;
}

export interface DbComment {
  _id: string;
  postId: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface DbEvent {
  _id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  neighbourhood: string;
  societyId: string | null;
  startAt: string;
  maxParticipants: number;
  organizerId: string;
  participantsCount: number;
  createdAt: string;
}

export interface DbEventParticipant {
  _id: string;
  eventId: string;
  userId: string;
  reminderEnabled: boolean;
  createdAt: string;
}

export interface DbServiceProvider {
  _id: string;
  userId: string;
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
  createdAt: string;
}

export interface DbBusiness {
  _id: string;
  ownerId: string;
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
  ratingAvg: number;
  reviewsCount: number;
  createdAt: string;
}

export interface DbReview {
  _id: string;
  targetType: 'Service' | 'Business';
  targetId: string;
  authorId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface DbProduct {
  _id: string;
  sellerId: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  imageUrl?: string;
  neighbourhood: string;
  status: 'Available' | 'Reserved' | 'Sold';
  contactNote: string;
  createdAt: string;
}

export interface DbSavedItem {
  _id: string;
  userId: string;
  itemType: 'Product' | 'Post' | 'Event' | 'Service' | 'Job';
  itemId: string;
  createdAt: string;
}

export interface DbJob {
  _id: string;
  employerId: string;
  title: string;
  companyName: string;
  category: string;
  description: string;
  jobType: string;
  payRange: string;
  neighbourhood: string;
  location: string;
  status: 'Open' | 'Closed';
  applicationsCount: number;
  createdAt: string;
}

export interface DbJobApplication {
  _id: string;
  jobId: string;
  applicantId: string;
  coverNote: string;
  contactPhone: string;
  status: string;
  createdAt: string;
}

export interface DbHelpRequest {
  _id: string;
  requesterId: string;
  type: string;
  title: string;
  description: string;
  urgency: string;
  neighbourhood: string;
  contactInfo: string;
  restrictContactToVerified: boolean;
  status: 'Open' | 'In Progress' | 'Fulfilled';
  helpers: Array<{ userId: string; note: string; createdAt: string }>;
  createdAt: string;
}

export interface DbEmergencyContact {
  _id: string;
  userId: string;
  name: string;
  relation: string;
  phone: string;
  createdAt: string;
}

export interface DbPoll {
  _id: string;
  creatorId: string;
  neighbourhood: string;
  question: string;
  options: Array<{ id: string; label: string; votesCount: number }>;
  closesAt: string;
  isClosed: boolean;
  totalVotes: number;
  createdAt: string;
}

export interface DbPollVote {
  _id: string;
  pollId: string;
  userId: string;
  optionId: string;
  createdAt: string;
}

export interface DbComplaint {
  _id: string;
  trackingCode: string;
  authorId: string;
  neighbourhood: string;
  societyId: string | null;
  category: string;
  title: string;
  description: string;
  imageUrl?: string;
  status: string;
  createdAt: string;
}

export interface DbComplaintUpdate {
  _id: string;
  complaintId: string;
  updatedBy: string;
  status: string;
  note: string;
  createdAt: string;
}

export interface DbCarpoolRide {
  _id: string;
  driverId: string;
  origin: string;
  destination: string;
  departureAt: string;
  seatsTotal: number;
  seatsAvailable: number;
  vehicleInfo: string;
  fareShare: string;
  neighbourhood: string;
  status: 'Active' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface DbRideRequest {
  _id: string;
  rideId: string;
  passengerId: string;
  seatsRequested: number;
  message: string;
  status: 'Pending' | 'Approved' | 'Declined';
  createdAt: string;
}

export interface DbPet {
  _id: string;
  ownerId: string;
  name: string;
  species: string;
  breed: string;
  age: string;
  postType: string;
  description: string;
  imageUrl: string;
  neighbourhood: string;
  status: 'Active' | 'Resolved';
  createdAt: string;
}

export interface DbNewsReport {
  _id: string;
  reporterId: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  neighbourhood: string;
  locationDetail: string;
  imageUrl?: string;
  status: 'Pending Review' | 'Verified' | 'Flagged' | 'Rejected';
  moderationNote?: string;
  verifiedBy?: string | null;
  aiAssessment: {
    spamRisk: 'Low' | 'Medium' | 'High';
    isPotentialDuplicate: boolean;
    summaryNote: string;
  };
  createdAt: string;
}

export interface DbNotification {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  linkPage: PageId;
  isRead: boolean;
  createdAt: string;
}

export interface DbConversation {
  _id: string;
  userId: string;
  title: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string; demoMode?: boolean; createdAt: string }>;
  updatedAt: string;
  createdAt: string;
}

export interface DbReport {
  _id: string;
  reporterId: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: 'Open' | 'Reviewed' | 'Dismissed';
  createdAt: string;
}

export interface DbAuditLog {
  _id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

class NexhoodDB extends Dexie {
  users!: Table<DbUser, string>;
  sessions!: Table<DbSession, string>;
  resetTokens!: Table<DbResetToken, string>;
  societies!: Table<DbSociety, string>;
  societyMembers!: Table<DbSocietyMember, string>;
  societyAnnouncements!: Table<DbSocietyAnnouncement, string>;
  posts!: Table<DbPost, string>;
  likes!: Table<DbLike, string>;
  comments!: Table<DbComment, string>;
  events!: Table<DbEvent, string>;
  eventParticipants!: Table<DbEventParticipant, string>;
  serviceProviders!: Table<DbServiceProvider, string>;
  businesses!: Table<DbBusiness, string>;
  reviews!: Table<DbReview, string>;
  products!: Table<DbProduct, string>;
  savedItems!: Table<DbSavedItem, string>;
  jobs!: Table<DbJob, string>;
  jobApplications!: Table<DbJobApplication, string>;
  helpRequests!: Table<DbHelpRequest, string>;
  emergencyContacts!: Table<DbEmergencyContact, string>;
  polls!: Table<DbPoll, string>;
  pollVotes!: Table<DbPollVote, string>;
  complaints!: Table<DbComplaint, string>;
  complaintUpdates!: Table<DbComplaintUpdate, string>;
  carpoolRides!: Table<DbCarpoolRide, string>;
  rideRequests!: Table<DbRideRequest, string>;
  pets!: Table<DbPet, string>;
  newsReports!: Table<DbNewsReport, string>;
  notifications!: Table<DbNotification, string>;
  conversations!: Table<DbConversation, string>;
  reports!: Table<DbReport, string>;
  auditLogs!: Table<DbAuditLog, string>;

  constructor() {
    super('nexhood_local_db');
    this.version(1).stores({
      users: '&_id, &email, role, verificationStatus, societyId, createdAt',
      sessions: '&_id, userId, createdAt',
      resetTokens: '&_id, email, expiresAt',
      societies: '&_id, neighbourhood, isPrivate, memberCount',
      societyMembers: '&_id, societyId, userId, [societyId+userId], status',
      societyAnnouncements: '&_id, societyId, createdAt',
      posts: '&_id, authorId, category, isHidden, createdAt',
      likes: '&_id, postId, userId, [postId+userId]',
      comments: '&_id, postId, authorId, createdAt',
      events: '&_id, societyId, category, startAt',
      eventParticipants: '&_id, eventId, userId, [eventId+userId]',
      serviceProviders: '&_id, userId, category, isAvailableNow, isVerified, ratingAvg',
      businesses: '&_id, ownerId, category, isNewInArea, createdAt',
      reviews: '&_id, targetType, targetId, authorId, createdAt',
      products: '&_id, sellerId, category, status, createdAt',
      savedItems: '&_id, userId, itemType, itemId, [userId+itemType+itemId], createdAt',
      jobs: '&_id, employerId, category, status, createdAt',
      jobApplications: '&_id, jobId, applicantId, [jobId+applicantId]',
      helpRequests: '&_id, requesterId, type, status, createdAt',
      emergencyContacts: '&_id, userId, createdAt',
      polls: '&_id, creatorId, createdAt',
      pollVotes: '&_id, pollId, userId, [pollId+userId]',
      complaints: '&_id, authorId, status, createdAt',
      complaintUpdates: '&_id, complaintId, createdAt',
      carpoolRides: '&_id, driverId, status, departureAt',
      rideRequests: '&_id, rideId, passengerId, [rideId+passengerId]',
      pets: '&_id, ownerId, postType, status, createdAt',
      newsReports: '&_id, reporterId, category, status, createdAt',
      notifications: '&_id, userId, isRead, createdAt',
      conversations: '&_id, userId, updatedAt',
      reports: '&_id, targetType, targetId, status, createdAt',
      auditLogs: '&_id, actorId, createdAt',
    });
  }
}

export const db = new NexhoodDB();

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function hashPasswordLocal(password: string): string {
  return bcrypt.hashSync(password, 8);
}

export function verifyPasswordLocal(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function toPublicUser(u: DbUser, society?: DbSociety | null): User {
  return {
    _id: u._id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    verificationStatus: u.verificationStatus,
    verificationDocNote: u.verificationDocNote,
    neighbourhood: u.neighbourhood,
    societyId: society
      ? { _id: society._id, name: society.name, neighbourhood: society.neighbourhood }
      : u.societyId || null,
    flatNumber: u.flatNumber,
    phone: u.phone,
    isPhonePublic: u.isPhonePublic,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    notificationPrefs: u.notificationPrefs,
    privacyPrefs: u.privacyPrefs,
    createdAt: u.createdAt,
  };
}

let seedPromise: Promise<void> | null = null;

export async function ensureDbSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

export async function resetDemoDatabase(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
  seedPromise = null;
  await ensureDbSeeded();
}

async function runSeedIfEmpty(): Promise<void> {
  const count = await db.users.count();
  if (count > 0) return;

  const now = new Date();
  const iso = (offsetMs = 0) => new Date(now.getTime() + offsetMs).toISOString();
  const demoHash = hashPasswordLocal('Nexhood@2026');

  const ananyaId = createId();
  const rohanId = createId();
  const priyaId = createId();
  const vikramId = createId();
  const meeraId = createId();
  const adminId = createId();

  const gulmoharId = createId();
  const banyanId = createId();

  const defaultNotif = { comments: true, events: true, nukkadAlerts: true, societyUpdates: true };
  const defaultPrivacy = { showFlatNumber: true, allowCarpoolMessages: true };

  await db.users.bulkAdd([
    {
      _id: ananyaId,
      email: 'ananya.sharma@nexhood.in',
      passwordHash: demoHash,
      fullName: 'Ananya Sharma',
      role: 'Society Administrator',
      verificationStatus: 'verified',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: gulmoharId,
      flatNumber: 'B-402',
      phone: '+91 98450 11223',
      bio: 'RWA Secretary at Gulmohar Greens & weekend urban gardener.',
      avatarUrl: '/src/assets/images/avatar_resident_default_1796055906238.jpg',
      notificationPrefs: defaultNotif,
      privacyPrefs: defaultPrivacy,
      createdAt: iso(-12 * 86400000),
    },
    {
      _id: rohanId,
      email: 'rohan.verma@nexhood.in',
      passwordHash: demoHash,
      fullName: 'Rohan Verma',
      role: 'Resident',
      verificationStatus: 'verified',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: gulmoharId,
      flatNumber: 'A-204',
      phone: '+91 98450 22334',
      bio: 'Product designer, morning runner & Golden Retriever parent.',
      avatarUrl: '/src/assets/images/avatar_resident_default_1796055906238.jpg',
      notificationPrefs: defaultNotif,
      privacyPrefs: defaultPrivacy,
      createdAt: iso(-10 * 86400000),
    },
    {
      _id: priyaId,
      email: 'priya.nair@nexhood.in',
      passwordHash: demoHash,
      fullName: 'Priya Nair',
      role: 'Local Business',
      verificationStatus: 'verified',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: null,
      flatNumber: 'Shop 12, 100ft Road',
      phone: '+91 98450 33445',
      isPhonePublic: true,
      bio: 'Founder of Nukkad Filter Coffee & Fresh Bakehouse.',
      notificationPrefs: defaultNotif,
      privacyPrefs: defaultPrivacy,
      createdAt: iso(-9 * 86400000),
    },
    {
      _id: vikramId,
      email: 'vikram.electric@nexhood.in',
      passwordHash: demoHash,
      fullName: 'Vikram Kulkarni',
      role: 'Service Provider',
      verificationStatus: 'verified',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: null,
      phone: '+91 98450 44556',
      isPhonePublic: true,
      bio: 'Licensed electrician & inverter specialist serving Sector 4 for 9 years.',
      notificationPrefs: defaultNotif,
      privacyPrefs: defaultPrivacy,
      createdAt: iso(-8 * 86400000),
    },
    {
      _id: meeraId,
      email: 'meera.iyer@nexhood.in',
      passwordHash: demoHash,
      fullName: 'Meera Iyer',
      role: 'Resident',
      verificationStatus: 'pending',
      verificationDocNote: 'Submitted utility bill for Flat C-108, Gulmohar Greens.',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: gulmoharId,
      flatNumber: 'C-108',
      bio: 'New resident in Sector 4! Looking forward to yoga & book clubs.',
      notificationPrefs: defaultNotif,
      privacyPrefs: defaultPrivacy,
      createdAt: iso(-2 * 86400000),
    },
    {
      _id: adminId,
      email: 'admin@nexhood.in',
      passwordHash: demoHash,
      fullName: 'Arjun Deshpande',
      role: 'Platform Administrator',
      verificationStatus: 'verified',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: gulmoharId,
      flatNumber: 'D-101',
      phone: '+91 98450 00001',
      bio: 'Neighbourhood Platform Moderator (Demo Admin).',
      avatarUrl: '/src/assets/images/avatar_resident_default_1796055906238.jpg',
      notificationPrefs: defaultNotif,
      privacyPrefs: defaultPrivacy,
      createdAt: iso(-14 * 86400000),
    },
  ]);

  await db.societies.bulkAdd([
    {
      _id: gulmoharId,
      name: 'Gulmohar Greens Residency',
      neighbourhood: 'Indiranagar Sector 4',
      city: 'Bengaluru',
      address: '12th Main, Indiranagar Sector 4',
      description: '180-apartment gated community with solar rooftop, rain harvesting, and central courtyard.',
      rules: [
        'Quiet hours from 10:30 PM to 6:30 AM across common lawns.',
        'Visitor vehicles must register at Main Gate via security pass.',
        'Wet and dry waste segregation is mandatory at doorstep collection at 8:00 AM.',
      ],
      maintenanceSchedule: 'Overhead water tank cleaning: 1st Sunday · Diesel generator test: Every Saturday 11:00 AM',
      isPrivate: true,
      createdBy: ananyaId,
      adminIds: [ananyaId, adminId],
      memberCount: 3,
      createdAt: iso(-12 * 86400000),
    },
    {
      _id: banyanId,
      name: 'Banyan Courtyard Enclave',
      neighbourhood: 'Indiranagar Sector 4',
      city: 'Bengaluru',
      address: '6th Cross, Indiranagar Sector 4',
      description: '64-home villa row community surrounding a 60-year-old Banyan avenue.',
      rules: [
        'Speed limit 15 km/h inside internal lanes.',
        'Pets must be on leash in common parks during evening hours.',
      ],
      maintenanceSchedule: 'Garden pruning & street light check every 2nd Wednesday',
      isPrivate: false,
      createdBy: rohanId,
      adminIds: [rohanId],
      memberCount: 1,
      createdAt: iso(-10 * 86400000),
    },
  ]);

  await db.societyMembers.bulkAdd([
    { _id: createId(), societyId: gulmoharId, userId: ananyaId, roleInSociety: 'Admin', status: 'approved', flatNumber: 'B-402', createdAt: iso(-12 * 86400000) },
    { _id: createId(), societyId: gulmoharId, userId: rohanId, roleInSociety: 'Member', status: 'approved', flatNumber: 'A-204', createdAt: iso(-10 * 86400000) },
    { _id: createId(), societyId: gulmoharId, userId: meeraId, roleInSociety: 'Member', status: 'pending', flatNumber: 'C-108', createdAt: iso(-2 * 86400000) },
    { _id: createId(), societyId: gulmoharId, userId: adminId, roleInSociety: 'Admin', status: 'approved', flatNumber: 'D-101', createdAt: iso(-11 * 86400000) },
    { _id: createId(), societyId: banyanId, userId: rohanId, roleInSociety: 'Admin', status: 'approved', flatNumber: 'Villa 14', createdAt: iso(-9 * 86400000) },
  ]);

  await db.societyAnnouncements.bulkAdd([
    {
      _id: createId(),
      societyId: gulmoharId,
      authorId: ananyaId,
      title: 'Solar Net-Metering Inspection Scheduled for Thursday',
      content: 'BESCOM inspection team will visit Block B terrace between 10:00 AM and 12:30 PM. Lift #2 will operate normally.',
      type: 'Maintenance',
      isPinned: true,
      createdAt: iso(-2 * 86400000),
    },
    {
      _id: createId(),
      societyId: gulmoharId,
      authorId: ananyaId,
      title: 'Sunday Morning Composting Workshop in Courtyard',
      content: 'Bring kitchen green-waste buckets at 9:00 AM near the pavilion. Compost starter kits will be distributed free to flat residents.',
      type: 'Announcement',
      isPinned: false,
      createdAt: iso(-1 * 86400000),
    },
  ]);

  const post1Id = createId();
  const post2Id = createId();

  await db.posts.bulkAdd([
    {
      _id: post1Id,
      authorId: rohanId,
      neighbourhood: 'Indiranagar Sector 4',
      societyId: gulmoharId,
      category: 'Celebration',
      content: 'Evening chai meetup near the courtyard pavilion turned into an impromptu acoustic jam! Grateful for neighbours who actually look out for one another.',
      imageUrl: '/src/assets/images/hero_nexhood_community_1796055903485.jpg',
      likesCount: 1,
      commentsCount: 1,
      isHidden: false,
      createdAt: iso(-6 * 3600000),
    },
    {
      _id: post2Id,
      authorId: ananyaId,
      neighbourhood: 'Indiranagar Sector 4',
      societyId: gulmoharId,
      category: 'Recommendation',
      content: 'Looking for someone who repairs wooden cane balcony chairs locally. Any trusted carpenter near 12th Main?',
      likesCount: 0,
      commentsCount: 0,
      isHidden: false,
      createdAt: iso(-18 * 3600000),
    },
  ]);

  await db.likes.add({
    _id: createId(),
    postId: post1Id,
    userId: ananyaId,
    createdAt: iso(-5 * 3600000),
  });

  await db.comments.add({
    _id: createId(),
    postId: post1Id,
    authorId: ananyaId,
    content: 'Next Saturday let us bring board games for the kids too!',
    createdAt: iso(-4 * 3600000),
  });

  const event1Id = createId();
  const event2Id = createId();

  await db.events.bulkAdd([
    {
      _id: event1Id,
      title: 'Sector 4 Sunday Badminton & Chai Social',
      description: 'Friendly mixed-doubles badminton matches followed by hot masala chai at the community court. All ages welcome.',
      category: 'Sports',
      location: 'Gulmohar Greens Central Court',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: gulmoharId,
      startAt: iso(3 * 86400000),
      maxParticipants: 32,
      organizerId: rohanId,
      participantsCount: 2,
      createdAt: iso(-3 * 86400000),
    },
    {
      _id: event2Id,
      title: 'Zero-Waste Terrace Gardening Workshop',
      description: 'Hands-on session on potting native curry leaf, tulsi, and cherry tomatoes in recycled terracotta containers.',
      category: 'Workshop',
      location: 'Banyan Courtyard Pavilion',
      neighbourhood: 'Indiranagar Sector 4',
      societyId: null,
      startAt: iso(6 * 86400000),
      maxParticipants: 25,
      organizerId: ananyaId,
      participantsCount: 1,
      createdAt: iso(-2 * 86400000),
    },
  ]);

  await db.eventParticipants.bulkAdd([
    { _id: createId(), eventId: event1Id, userId: rohanId, reminderEnabled: true, createdAt: iso(-3 * 86400000) },
    { _id: createId(), eventId: event1Id, userId: ananyaId, reminderEnabled: true, createdAt: iso(-2 * 86400000) },
    { _id: createId(), eventId: event2Id, userId: ananyaId, reminderEnabled: true, createdAt: iso(-2 * 86400000) },
  ]);

  const srv1Id = createId();
  const srv2Id = createId();

  await db.serviceProviders.bulkAdd([
    {
      _id: srv1Id,
      userId: vikramId,
      businessName: 'Kulkarni Electrical & Inverter Care',
      category: 'Electricians',
      description: 'MCB trips, UPS/inverter wiring, ceiling fans, smart switches, and appliance earthing checks within 30 mins.',
      neighbourhood: 'Indiranagar Sector 4',
      hourlyRate: '₹300 visit charge',
      availability: 'Mon–Sun · 7:30 AM – 9:00 PM',
      isAvailableNow: true,
      phone: '+91 98450 44556',
      isVerified: true,
      ratingAvg: 4.9,
      reviewsCount: 1,
      createdAt: iso(-8 * 86400000),
    },
    {
      _id: srv2Id,
      userId: vikramId,
      businessName: 'Kaveri Plumbing & Leak Solutions',
      category: 'Plumbers',
      description: 'Concealed pipe leak detection, bathroom fittings, motor pump repair, and overhead tank valve replacement.',
      neighbourhood: 'Indiranagar Sector 4',
      hourlyRate: '₹350 visit charge',
      availability: 'Mon–Sat · 8:00 AM – 7:30 PM',
      isAvailableNow: true,
      phone: '+91 98450 55667',
      isVerified: true,
      ratingAvg: 4.7,
      reviewsCount: 0,
      createdAt: iso(-7 * 86400000),
    },
  ]);

  await db.reviews.add({
    _id: createId(),
    targetType: 'Service',
    targetId: srv1Id,
    authorId: ananyaId,
    rating: 5,
    comment: 'Fixed our society corridor timer switch cleanly in 20 minutes with transparent billing.',
    createdAt: iso(-3 * 86400000),
  });

  await db.businesses.bulkAdd([
    {
      _id: createId(),
      ownerId: priyaId,
      name: 'Nukkad Filter Coffee & Bakehouse',
      category: 'Restaurant & Cafe',
      description: 'Fresh South Indian degree filter coffee, millet sourdough loaves, and warm evening snacks right on 12th Main corner.',
      address: 'Shop 12, 12th Main Corner, Indiranagar Sector 4',
      neighbourhood: 'Indiranagar Sector 4',
      lat: 12.9721,
      lng: 77.6418,
      isNewInArea: true,
      openHours: '6:30 AM – 9:30 PM',
      phone: '+91 98450 33445',
      isVerified: true,
      ratingAvg: 4.8,
      reviewsCount: 14,
      createdAt: iso(-5 * 86400000),
    },
    {
      _id: createId(),
      ownerId: priyaId,
      name: 'Sanjeevani 24x7 Neighbourhood Pharmacy',
      category: 'Medical Store',
      description: 'Prescription medicines, senior blood-pressure check, and free doorstep delivery inside Sector 4.',
      address: '8th Cross Main Road, Indiranagar Sector 4',
      neighbourhood: 'Indiranagar Sector 4',
      lat: 12.9708,
      lng: 77.6395,
      isNewInArea: false,
      openHours: 'Open 24 Hours',
      phone: '+91 80 4123 7788',
      isVerified: true,
      ratingAvg: 4.9,
      reviewsCount: 22,
      createdAt: iso(-12 * 86400000),
    },
    {
      _id: createId(),
      ownerId: priyaId,
      name: 'Annapurna Organic Kirana & Dairy',
      category: 'Grocery Store',
      description: 'Farm-fresh A2 milk, cold-pressed oils, seasonal vegetables, and zero-plastic refill staples.',
      address: '10th Main, Opposite Banyan Park, Indiranagar Sector 4',
      neighbourhood: 'Indiranagar Sector 4',
      lat: 12.9734,
      lng: 77.6402,
      isNewInArea: true,
      openHours: '6:00 AM – 10:00 PM',
      phone: '+91 98450 77890',
      isVerified: true,
      ratingAvg: 4.7,
      reviewsCount: 9,
      createdAt: iso(-3 * 86400000),
    },
  ]);

  await db.products.bulkAdd([
    {
      _id: createId(),
      sellerId: rohanId,
      title: 'Thousand Cream City Cycling Helmet + Ceramic Planters',
      description: 'Barely used matte cream urban commuter helmet (size M) and two handmade terracotta planters from balcony.',
      price: 1850,
      category: 'Bicycles & Sports',
      condition: 'Like New',
      imageUrl: '/src/assets/images/feature_local_marketplace_1796055905337.jpg',
      neighbourhood: 'Indiranagar Sector 4',
      status: 'Available',
      contactNote: 'Pickup at Gulmohar Greens Gate A after 6 PM',
      createdAt: iso(-2 * 86400000),
    },
    {
      _id: createId(),
      sellerId: ananyaId,
      title: 'Solid Teak Study Table (4ft x 2ft)',
      description: 'Sturdy handcrafted teak wood desk with 2 drawers, ideal for work-from-home setup.',
      price: 6500,
      category: 'Furniture',
      condition: 'Good',
      neighbourhood: 'Indiranagar Sector 4',
      status: 'Available',
      contactNote: 'Inspect in B-402 lobby over weekend',
      createdAt: iso(-4 * 86400000),
    },
  ]);

  await db.jobs.bulkAdd([
    {
      _id: createId(),
      employerId: priyaId,
      title: 'Morning Counter Barista & Cashier',
      companyName: 'Nukkad Filter Coffee & Bakehouse',
      category: 'Retail & Store',
      description: 'Friendly morning shift (6:30 AM – 1:30 PM) handling espresso/filter coffee prep and customer billing. Meals included.',
      jobType: 'Part-Time',
      payRange: '₹14,000 – ₹17,000 / month',
      neighbourhood: 'Indiranagar Sector 4',
      location: '12th Main Corner',
      status: 'Open',
      applicationsCount: 0,
      createdAt: iso(-3 * 86400000),
    },
    {
      _id: createId(),
      employerId: ananyaId,
      title: 'Class 8–10 Mathematics Home Tutor',
      companyName: 'Sector 4 Study Circle',
      category: 'Teaching & Tutoring',
      description: 'Evening 5:30 PM – 7:00 PM CBSE Mathematics coaching for 3 students in Gulmohar Greens library room.',
      jobType: 'Part-Time',
      payRange: '₹9,000 / month',
      neighbourhood: 'Indiranagar Sector 4',
      location: 'Gulmohar Greens',
      status: 'Open',
      applicationsCount: 0,
      createdAt: iso(-5 * 86400000),
    },
  ]);

  await db.helpRequests.bulkAdd([
    {
      _id: createId(),
      requesterId: ananyaId,
      type: 'Senior Support',
      title: 'Evening Walk Companion Needed for Senior Resident in Block C',
      description: 'Mr. Subramanian (76) is recovering from a knee sprain and would appreciate a 20-minute evening walk companion inside the courtyard.',
      urgency: 'Normal',
      neighbourhood: 'Indiranagar Sector 4',
      contactInfo: 'Contact Ananya at Flat B-402 (+91 98450 11223)',
      restrictContactToVerified: true,
      status: 'Open',
      helpers: [],
      createdAt: iso(-1 * 86400000),
    },
    {
      _id: createId(),
      requesterId: rohanId,
      type: 'Blood Donation',
      title: 'Urgent O+ Blood Donor Needed at Manipal Old Airport Road',
      description: 'One unit O+ platelets requested for a Sector 4 resident undergoing scheduled surgery tomorrow morning.',
      urgency: 'Critical',
      neighbourhood: 'Indiranagar Sector 4',
      contactInfo: 'Rohan Verma · +91 98450 22334',
      restrictContactToVerified: true,
      status: 'Open',
      helpers: [],
      createdAt: iso(-4 * 3600000),
    },
  ]);

  await db.polls.add({
    _id: createId(),
    creatorId: ananyaId,
    neighbourhood: 'Indiranagar Sector 4',
    question: 'Which Sunday morning community upgrade should our RWA prioritize this quarter?',
    options: [
      { id: 'opt_1', label: 'Covered bicycle & EV scooter charging rack near Gate 2', votesCount: 14 },
      { id: 'opt_2', label: 'Senior citizens shaded seating & herbal garden corner', votesCount: 19 },
      { id: 'opt_3', label: 'Solar motion-sensor LEDs along rear walkway', votesCount: 11 },
    ],
    closesAt: iso(10 * 86400000),
    isClosed: false,
    totalVotes: 44,
    createdAt: iso(-2 * 86400000),
  });

  const complaint1Id = createId();
  await db.complaints.add({
    _id: complaint1Id,
    trackingCode: 'NXH-CMP-4091',
    authorId: rohanId,
    neighbourhood: 'Indiranagar Sector 4',
    societyId: gulmoharId,
    category: 'Streetlight & Roads',
    title: 'Streetlight pole #14 flickering outside Gate B',
    description: 'The LED fixture near Gate B pedestrian exit has been flickering since Tuesday evening, making evening walks dark.',
    status: 'In Progress',
    createdAt: iso(-2 * 86400000),
  });

  await db.complaintUpdates.bulkAdd([
    {
      _id: createId(),
      complaintId: complaint1Id,
      updatedBy: rohanId,
      status: 'Submitted',
      note: 'Complaint logged with Gate B photo reference.',
      createdAt: iso(-2 * 86400000),
    },
    {
      _id: createId(),
      complaintId: complaint1Id,
      updatedBy: ananyaId,
      status: 'In Progress',
      note: 'BESCOM ward lineman & society electrician scheduled replacement ballast for tomorrow 11 AM.',
      createdAt: iso(-1 * 86400000),
    },
  ]);

  await db.carpoolRides.add({
    _id: createId(),
    driverId: rohanId,
    origin: 'Indiranagar Sector 4 Main Gate',
    destination: 'Bellandur Ecospace Tech Park',
    departureAt: iso(86400000),
    seatsTotal: 3,
    seatsAvailable: 2,
    vehicleInfo: 'White Tata Nexon EV',
    fareShare: '₹75 fuel/charge share',
    neighbourhood: 'Indiranagar Sector 4',
    status: 'Active',
    createdAt: iso(-8 * 3600000),
  });

  await db.pets.add({
    _id: createId(),
    ownerId: rohanId,
    name: 'Simba',
    species: 'Dog',
    breed: 'Golden Retriever',
    age: '3 years',
    postType: 'Meetup',
    description: 'Friendly golden retriever who loves morning lawn walks at 7 AM. Organizing a Saturday puppy socialization hour!',
    imageUrl: '/src/assets/images/feature_pet_community_1796055904686.jpg',
    neighbourhood: 'Indiranagar Sector 4',
    status: 'Active',
    createdAt: iso(-3 * 86400000),
  });

  await db.newsReports.bulkAdd([
    {
      _id: createId(),
      reporterId: priyaId,
      title: '12th Main Water Pipeline Valve Replacement Completed Early',
      summary: 'BWSSB completed scheduled valve maintenance near 12th Main junction; normal water pressure restored across Sector 4.',
      content: 'BWSSB engineers wrapped up the main feeder valve replacement at 7:45 AM ahead of the 10:00 AM window. All residential sumps in Sector 4 are receiving regular pressure.',
      category: 'Power & Water',
      neighbourhood: 'Indiranagar Sector 4',
      locationDetail: '12th Main & 6th Cross Junction',
      imageUrl: '/src/assets/images/feature_nukkad_news_1796055904529.jpg',
      status: 'Verified',
      moderationNote: 'Verified against BWSSB ward update and society pump house reading.',
      verifiedBy: ananyaId,
      aiAssessment: {
        spamRisk: 'Low',
        isPotentialDuplicate: false,
        summaryNote: 'Civic utility confirmation with specific location and timing.',
      },
      createdAt: iso(-5 * 3600000),
    },
    {
      _id: createId(),
      reporterId: rohanId,
      title: 'Traffic Diversion Near 100ft Road Metro Footbridge Until 6 PM',
      summary: 'Repaving work on one lane near the metro pillar has slowed southbound traffic; commuters advised to take 12th Main bypass.',
      content: 'Traffic police placed cones along 150m stretch near the footbridge for fresh asphalt patchwork. Expect 10-minute delays during afternoon peak.',
      category: 'Traffic & Roads',
      neighbourhood: 'Indiranagar Sector 4',
      locationDetail: '100ft Road Southbound',
      status: 'Pending Review',
      aiAssessment: {
        spamRisk: 'Low',
        isPotentialDuplicate: false,
        summaryNote: 'Pending human moderator confirmation before Verified badge.',
      },
      createdAt: iso(-2 * 3600000),
    },
  ]);

  await db.notifications.bulkAdd([
    {
      _id: createId(),
      userId: rohanId,
      type: 'complaint',
      title: 'Complaint NXH-CMP-4091 Updated',
      message: 'Ananya Sharma updated status to In Progress: BESCOM lineman scheduled for tomorrow 11 AM.',
      linkPage: 'complaints',
      isRead: false,
      createdAt: iso(-1 * 86400000),
    },
    {
      _id: createId(),
      userId: ananyaId,
      type: 'verification',
      title: 'Resident Verification Request',
      message: 'Meera Iyer (Flat C-108) requested resident verification in Gulmohar Greens.',
      linkPage: 'admin',
      isRead: false,
      createdAt: iso(-12 * 3600000),
    },
    {
      _id: createId(),
      userId: adminId,
      type: 'verification',
      title: 'Pending Verification Queue',
      message: '1 resident verification and 1 NUKKAD report awaiting review.',
      linkPage: 'admin',
      isRead: false,
      createdAt: iso(-6 * 3600000),
    },
  ]);
}

// ---------------- LOCAL RULE-BASED SCREENING & MITRA DEMO ENGINE ----------------

export function screenNukkadReportLocal(
  title: string,
  content: string,
  recentTitles: string[]
): { spamRisk: 'Low' | 'Medium' | 'High'; isPotentialDuplicate: boolean; summaryNote: string } {
  const combined = `${title} ${content}`.toLowerCase();
  const spamSignals = [
    'guaranteed return',
    'double your money',
    'free iphone',
    'lottery',
    'click here',
    'http://',
    'https://',
    'crypto airdrop',
    'forward to 10 groups',
    'urgent kyc update',
  ];
  const matchedSpam = spamSignals.filter((sig) => combined.includes(sig));

  const titleWords = new Set(
    title
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3)
  );
  const isPotentialDuplicate = recentTitles.some((existing) => {
    const existingWords = existing
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3);
    if (existingWords.length === 0 || titleWords.size === 0) return false;
    const overlap = existingWords.filter((w) => titleWords.has(w)).length;
    return overlap / Math.min(existingWords.length, titleWords.size) >= 0.5;
  });

  if (matchedSpam.length > 0) {
    return {
      spamRisk: 'High',
      isPotentialDuplicate,
      summaryNote: `Local rule screening flagged suspicious keyword(s): ${matchedSpam.join(', ')}. Held for moderator review.`,
    };
  }

  return {
    spamRisk: content.trim().length < 25 ? 'Medium' : 'Low',
    isPotentialDuplicate,
    summaryNote: isPotentialDuplicate
      ? 'Local screening noted similarity to an existing recent street report. Awaiting human moderator review.'
      : 'Local screening passed basic checks. Pending human moderator confirmation before Verified badge.',
  };
}

export async function runLocalMitraAssistant(user: User, rawMessage: string): Promise<{ reply: string; demoMode: true }> {
  const q = rawMessage.trim();
  const lower = q.toLowerCase();

  const [services, businesses, events, news, posts, products, jobs, helpRequests] = await Promise.all([
    db.serviceProviders.toArray(),
    db.businesses.toArray(),
    db.events.toArray(),
    db.newsReports.toArray(),
    db.posts.filter((p) => !p.isHidden).toArray(),
    db.products.toArray(),
    db.jobs.toArray(),
    db.helpRequests.toArray(),
  ]);

  // 1. Emergency Guidance
  if (/(emergency|ambulance|police|fire|helpline|sos|accident|112)/i.test(lower)) {
    return {
      demoMode: true,
      reply: [
        `[Demo Mode · Local Assistant] Emergency Guidance for ${user.neighbourhood}:`,
        '• National Unified Emergency: 112',
        '• Police Control Room: 100 | Ambulance: 108 | Fire & Rescue: 101',
        '• Women Helpline: 1091 | Senior Citizen Helpline: 14567',
        'Tip: Open the Emergency Center from the sidebar to call helplines directly, view saved family contacts, or generate GPS coordinates with explicit consent.',
      ].join('\n'),
    };
  }

  // 2. Scam / WhatsApp Forward Check
  if (/(scam|fraud|kyc|otp|lottery|forward|whatsapp|suspicious|link|fake)/i.test(lower)) {
    const redFlags: string[] = [];
    if (/otp|pin|cvv|kyc|bank|blocked|suspend/i.test(lower)) redFlags.push('Requests banking/KYC/OTP action');
    if (/urgent|24 hours|immediately|last chance/i.test(lower)) redFlags.push('Artificial urgency pressure');
    if (/http|bit\.ly|tinyurl|click/i.test(lower)) redFlags.push('Unverified external URL');
    if (/prize|lottery|won|free|guaranteed/i.test(lower)) redFlags.push('Too-good-to-be-true reward claim');

    return {
      demoMode: true,
      reply: [
        '[Demo Mode · Local Scam Check]',
        redFlags.length > 0
          ? `Caution — detected potential forward/scam patterns: ${redFlags.join('; ')}.`
          : 'No obvious phishing keywords spotted in your message, though you should always verify civic/utility notices independently.',
        '• Never share OTPs, Aadhaar/PAN photos, or click shortened links from unknown forwards.',
        '• Check the NUKKAD News desk for Verified civic and utility alerts confirmed by society moderators.',
      ].join('\n'),
    };
  }

  // 3. Translation & Hindi/English Neighbourhood Phrasebook
  if (/(translate|hindi|english|meaning|kya hai|paani|tanki|bijli|safai)/i.test(lower)) {
    if (lower.includes('paani ki tanki') || (lower.includes('tanki') && lower.includes('9'))) {
      return {
        demoMode: true,
        reply: [
          '[Demo Mode · Local Neighbourhood Translation]',
          'Original: "Paani ki tanki kal subah 9 baje saaf hogi"',
          'English: "The overhead water tank will be cleaned tomorrow morning at 9:00 AM."',
          'Tip: Residents are usually advised to store drinking and utility water beforehand. Check your Society board for maintenance timings.',
        ].join('\n'),
      };
    }

    const glossary: Array<[RegExp, string]> = [
      [/paani|jal|water/i, 'Paani / Jal = Water supply (check NUKKAD Power & Water or Society Maintenance)'],
      [/bijli|light|power/i, 'Bijli = Electricity / power backup (check Complaint Tracker or Society notices)'],
      [/safai|kachra|waste/i, 'Safai / Kachra = Cleaning & waste segregation'],
      [/chutti|band/i, 'Chutti / Band = Holiday or closed'],
      [/subah|kal|aaj/i, 'Subah = Morning · Kal = Tomorrow/Yesterday · Aaj = Today'],
    ];
    const matched = glossary.filter(([rx]) => rx.test(lower)).map(([, meaning]) => `• ${meaning}`);

    return {
      demoMode: true,
      reply: [
        '[Demo Mode · Local Phrasebook]',
        ...(matched.length > 0
          ? matched
          : [
              'Common society terms: Paani (water), Bijli (electricity), Tanki safai (tank cleaning), Gate pass (visitor entry), Marammat (repair/maintenance).',
            ]),
        'Note: Live generative translation requires an external LLM API, which is disabled in zero-key Demo Mode.',
      ].join('\n'),
    };
  }

  // 4. NUKKAD News Summary
  if (/(nukkad|news|alert|water|traffic|power|update|digest)/i.test(lower)) {
    const verified = news.filter((n) => n.status === 'Verified');
    const pending = news.filter((n) => n.status === 'Pending Review');
    const lines = [
      `[Demo Mode · Local NUKKAD Summary for ${user.neighbourhood}]`,
      verified.length > 0
        ? `Verified Reports (${verified.length}):`
        : 'No Verified NUKKAD reports yet.',
      ...verified.slice(0, 4).map((n) => `• [Verified] ${n.title} (${n.locationDetail}) — ${n.summary}`),
    ];
    if (pending.length > 0) {
      lines.push(`Pending Moderator Review (${pending.length}):`);
      lines.push(...pending.slice(0, 2).map((n) => `• [Unverified · Pending] ${n.title}`));
    }
    return { demoMode: true, reply: lines.join('\n') };
  }

  // 5. Local Services Search
  if (/(electric|plumb|carpenter|clean|ac|repair|mechanic|tutor|salon|service|technician|fix)/i.test(lower)) {
    const words = lower.split(/\W+/).filter((w) => w.length > 2);
    const matching = services.filter((s) => {
      const hay = `${s.businessName} ${s.category} ${s.description}`.toLowerCase();
      return words.some((w) => hay.includes(w));
    });
    const results = matching.length > 0 ? matching : services;
    return {
      demoMode: true,
      reply: [
        `[Demo Mode · Local Services in ${user.neighbourhood}]`,
        ...(results.length > 0
          ? results.slice(0, 5).map(
              (s) =>
                `• ${s.businessName} (${s.category}) — ${s.hourlyRate} · Rating ${s.ratingAvg}/5 · ${s.availability} · Call: ${s.phone}`
            )
          : ['No matching service providers found in local storage yet.']),
        'Open "Local Services" in the sidebar to filter by category or read neighbour reviews.',
      ].join('\n'),
    };
  }

  // 6. Events & Activities
  if (/(event|activity|activities|meetup|badminton|workshop|weekend|join|club)/i.test(lower)) {
    return {
      demoMode: true,
      reply: [
        `[Demo Mode · Upcoming Events in ${user.neighbourhood}]`,
        ...(events.length > 0
          ? events
              .slice(0, 5)
              .map(
                (e) =>
                  `• ${e.title} (${e.category}) — ${new Date(e.startAt).toLocaleString()} at ${e.location} (${e.participantsCount}/${e.maxParticipants} going)`
              )
          : ['No upcoming events scheduled yet.']),
        'Open "Activity Hub" in the sidebar to RSVP or host a neighbourhood event.',
      ].join('\n'),
    };
  }

  // 7. New in Area / Businesses / Shops / Cafes / Pharmacy
  if (/(business|shop|cafe|coffee|pharmacy|medical|grocery|store|new in area|map|nearby|recommend)/i.test(lower)) {
    const words = lower.split(/\W+/).filter((w) => w.length > 2);
    const matchedBiz = businesses.filter((b) => {
      const hay = `${b.name} ${b.category} ${b.description} ${b.address}`.toLowerCase();
      return words.some((w) => hay.includes(w));
    });
    const list = matchedBiz.length > 0 ? matchedBiz : businesses;
    return {
      demoMode: true,
      reply: [
        `[Demo Mode · Nearby Places in ${user.neighbourhood}]`,
        ...list.slice(0, 5).map(
          (b) =>
            `• ${b.name} (${b.category}${b.isNewInArea ? ' · Newly Opened' : ''}) — ${b.address} · Hours: ${b.openHours}`
        ),
        'Open "New in Your Area" to explore all locations on the interactive OpenStreetMap.',
      ].join('\n'),
    };
  }

  // 8. Marketplace, Jobs, Help, Navigation
  if (/(buy|sell|market|table|helmet|job|hire|tutor|vacancy|blood|help|carpool|pet|complaint|poll|society)/i.test(lower)) {
    const hits: string[] = [];
    if (/(buy|sell|market|table|helmet)/i.test(lower) && products.length > 0) {
      hits.push('Buy & Sell Listings:');
      products.slice(0, 3).forEach((p) => hits.push(`• ${p.title} — ₹${p.price} (${p.status})`));
    }
    if (/(job|hire|tutor|vacancy)/i.test(lower) && jobs.length > 0) {
      hits.push('Local Jobs:');
      jobs.slice(0, 3).forEach((j) => hits.push(`• ${j.title} at ${j.companyName} — ${j.payRange}`));
    }
    if (/(blood|help|senior)/i.test(lower) && helpRequests.length > 0) {
      hits.push('Active Community Help Requests:');
      helpRequests.slice(0, 3).forEach((h) => hits.push(`• [${h.urgency}] ${h.title} (${h.status})`));
    }
    if (hits.length > 0) {
      return {
        demoMode: true,
        reply: [`[Demo Mode · Local Neighbourhood Search]`, ...hits].join('\n'),
      };
    }
  }

  // 9. Keyword search across all IndexedDB posts, services, businesses, news
  const tokens = lower.split(/\W+/).filter((w) => w.length > 2);
  const postHits = posts.filter((p) => tokens.some((t) => p.content.toLowerCase().includes(t)));
  const bizHits = businesses.filter((b) => tokens.some((t) => `${b.name} ${b.category} ${b.description}`.toLowerCase().includes(t)));
  const srvHits = services.filter((s) => tokens.some((t) => `${s.businessName} ${s.category} ${s.description}`.toLowerCase().includes(t)));

  if (postHits.length > 0 || bizHits.length > 0 || srvHits.length > 0) {
    const lines = [`[Demo Mode · Search Results in ${user.neighbourhood}]`];
    srvHits.slice(0, 3).forEach((s) => lines.push(`• Service: ${s.businessName} (${s.category}) — ${s.hourlyRate} · ${s.phone}`));
    bizHits.slice(0, 3).forEach((b) => lines.push(`• Local Place: ${b.name} (${b.category}) — ${b.address}`));
    postHits.slice(0, 3).forEach((p) => lines.push(`• Post [${p.category}]: "${p.content.slice(0, 110)}..."`));
    return { demoMode: true, reply: lines.join('\n') };
  }

  return {
    demoMode: true,
    reply: [
      `Namaste ${user.fullName}! I am MITRA (Demo Mode · Local Rule-Based Assistant).`,
      `I currently see ${services.length} local service providers, ${businesses.length} neighbourhood shops, ${events.length} upcoming events, and ${news.filter((n) => n.status === 'Verified').length} verified NUKKAD reports stored locally in ${user.neighbourhood}.`,
      'Try asking me to:',
      '• "Recommend verified electricians or plumbers near me"',
      '• "Summarize today’s verified NUKKAD neighbourhood news"',
      '• "What upcoming activities or events can I join?"',
      '• "Show local cafes or pharmacies near me"',
      '• "Translate: Paani ki tanki kal subah 9 baje saaf hogi"',
    ].join('\n'),
  };
}
