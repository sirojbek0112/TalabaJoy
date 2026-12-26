export type Lang = 'uz' | 'ru' | 'en';
export type UserRole = 'student' | 'landlord' | 'admin';

export type AccommodationType =
  | 'student_dormitory'
  | 'private_dormitory'
  | 'apartment'
  | 'shared_apartment'
  | 'private_room'
  | 'shared_room';

export type GenderRestriction = 'any' | 'male' | 'female';
export type ListingStatus = 'pending' | 'active' | 'rejected' | 'paused';
export type CleanlinessLevel = 'relaxed' | 'tidy' | 'very_clean';
export type SleepSchedule = 'early_bird' | 'flexible' | 'night_owl';
export type SmokingPreference = 'non_smoker' | 'outdoor_only' | 'smoker';

export interface LocalizedText {
  uz: string;
  ru: string;
  en: string;
}

export interface CityRecord {
  id: string;
  slug: string;
  name: LocalizedText;
  region: LocalizedText;
  lat: number;
  lng: number;
  mapX: number; // 0..100 SVG coordinate
  mapY: number; // 0..100 SVG coordinate
  description: LocalizedText;
  avgMonthlyUzs: number;
}

export interface UniversityRecord {
  id: string;
  slug: string;
  shortName: string;
  name: LocalizedText;
  citySlug: string;
  district: string;
  studentCount: number;
  hasOfficialDorm: boolean;
  lat: number;
  lng: number;
}

export interface RoommatePreferences {
  universitySlug: string;
  faculty: string;
  courseYear: number;
  preferredCity: string;
  budgetMin: number;
  budgetMax: number;
  preferredType: AccommodationType | 'any';
  preferredRoommateCount: number;
  cleanliness: CleanlinessLevel;
  sleepSchedule: SleepSchedule;
  smoking: SmokingPreference;
  studyHabit: 'quiet' | 'balanced' | 'group';
  guestsAllowed: 'rarely' | 'occasionally' | 'open';
  bio: string;
  gender: 'male' | 'female' | 'prefer_not_to_say';
  lookingForRoommate: boolean;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  fullName: string;
  phone: string;
  role: UserRole;
  avatarUrl: string;
  emailVerified: boolean;
  isVerified: boolean;
  isBanned: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: string | null;
  blockedUserIds: string[];
  recentlyViewedIds: string[];
  // Student-specific
  studentProfile?: RoommatePreferences;
  // Landlord-specific
  landlordProfile?: {
    companyName: string;
    bio: string;
    responseRate: number;
    responseTimeMinutes: number;
    idSubmitted: boolean;
  };
}

export interface SafeUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  avatarUrl: string;
  emailVerified: boolean;
  isVerified: boolean;
  isBanned: boolean;
  isDemo: boolean;
  createdAt: string;
  blockedUserIds: string[];
  studentProfile?: RoommatePreferences;
  landlordProfile?: {
    companyName: string;
    bio: string;
    responseRate: number;
    responseTimeMinutes: number;
    idSubmitted: boolean;
  };
}

export interface AccommodationRecord {
  id: string;
  slug: string;
  ownerId: string;
  title: LocalizedText;
  description: LocalizedText;
  type: AccommodationType;
  citySlug: string;
  district: string;
  address: string;
  nearUniversitySlug: string;
  distanceKm: number;
  priceMonthlyUzs: number;
  depositUzs: number;
  rooms: number;
  beds: number;
  availableBeds: number;
  areaSqm: number;
  floor: number;
  totalFloors: number;
  genderRestriction: GenderRestriction;
  furnished: boolean;
  internet: boolean;
  utilitiesIncluded: boolean;
  amenities: string[];
  rules: LocalizedText[];
  availableFrom: string;
  images: string[];
  contactPhone: string;
  contactTelegram: string;
  isOfficialUniversity: boolean;
  isVerified: boolean;
  isFeatured: boolean;
  isDemo: boolean;
  status: ListingStatus;
  views: number;
  totalCapacity?: number;
  applicationInstructions?: LocalizedText;
  roomTypeBreakdown?: { label: LocalizedText; monthlyUzs: number; bedsAvailable: number }[];
  lat: number;
  lng: number;
  mapOffsetX: number;
  mapOffsetY: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoommateRequestRecord {
  id: string;
  fromUserId: string;
  toUserId: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  compatibilityScore: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationRecord {
  id: string;
  participantIds: [string, string];
  listingId?: string | null;
  createdAt: string;
  updatedAt: string;
  lastMessageText: string;
  lastMessageAt: string;
  lastMessageSenderId: string;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  imageUrl?: string | null;
  readBy: string[];
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetType: 'listing' | 'user';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationRequestRecord {
  id: string;
  userId: string;
  targetType: 'user' | 'listing';
  targetId: string;
  documentType: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: LocalizedText;
  body: LocalizedText;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface FavoriteRecord {
  userId: string;
  listingId: string;
  createdAt: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

export interface PlatformSettings {
  requireListingApproval: boolean;
  allowNewRegistrations: boolean;
  maintenanceBanner: string;
  supportPhone: string;
  supportEmail: string;
  supportTelegram: string;
}

export interface DatabaseSchema {
  users: UserRecord[];
  sessions: SessionRecord[];
  cities: CityRecord[];
  universities: UniversityRecord[];
  accommodations: AccommodationRecord[];
  favorites: FavoriteRecord[];
  roommateRequests: RoommateRequestRecord[];
  conversations: ConversationRecord[];
  messages: MessageRecord[];
  reports: ReportRecord[];
  verificationRequests: VerificationRequestRecord[];
  notifications: NotificationRecord[];
  settings: PlatformSettings;
}
