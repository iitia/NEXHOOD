export type UserRole =
  | 'Resident'
  | 'Local Business'
  | 'Service Provider'
  | 'Society Administrator'
  | 'Platform Administrator';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type PageId =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'feed'
  | 'societies'
  | 'events'
  | 'services'
  | 'new-in-area'
  | 'jobs'
  | 'marketplace'
  | 'help'
  | 'emergency'
  | 'polls'
  | 'complaints'
  | 'carpool'
  | 'pets'
  | 'nukkad'
  | 'mitra'
  | 'profile'
  | 'notifications'
  | 'settings'
  | 'admin';

export interface User {
  _id: string;
  email: string;
  fullName: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  verificationDocNote?: string;
  neighbourhood: string;
  societyId?: { _id: string; name: string; neighbourhood: string } | string | null;
  flatNumber?: string;
  phone?: string;
  isPhonePublic?: boolean;
  avatarUrl?: string;
  bio?: string;
  notificationPrefs?: {
    comments: boolean;
    events: boolean;
    nukkadAlerts: boolean;
    societyUpdates: boolean;
  };
  privacyPrefs?: {
    showFlatNumber: boolean;
    allowCarpoolMessages: boolean;
  };
  createdAt?: string;
}

export interface IntegrationConfig {
  storageMode: string;
  authMode: string;
  mapProvider: string;
  aiMode: string;
}

export interface PublicStats {
  residentsCount: number;
  verifiedCount: number;
  societiesCount: number;
  servicesCount: number;
  businessesCount: number;
  postsCount: number;
}
