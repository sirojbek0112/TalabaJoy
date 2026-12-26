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

export interface CityItem {
  id: string;
  slug: string;
  name: LocalizedText;
  region: LocalizedText;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  description: LocalizedText;
  avgMonthlyUzs: number;
  listingCount: number;
}

export interface UniversityItem {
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
  listingCount: number;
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

export interface DecoratedListing {
  id: string;
  slug: string;
  ownerId: string;
  title: LocalizedText;
  description: LocalizedText;
  type: AccommodationType;
  citySlug: string;
  cityName: LocalizedText;
  district: string;
  address: string;
  nearUniversitySlug: string;
  university: { slug: string; shortName: string; name: LocalizedText } | null;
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
  owner: {
    id: string;
    fullName: string;
    role: UserRole;
    isVerified: boolean;
    isDemo: boolean;
    landlordProfile?: SafeUser['landlordProfile'];
  } | null;
  isFavorited: boolean;
}

export interface CompatibilityFactor {
  key: 'budget' | 'city' | 'university' | 'cleanliness' | 'sleep' | 'smoking' | 'study';
  score: number;
  maxScore: number;
  matched: boolean;
}

export interface RoommateCandidate {
  id: string;
  fullName: string;
  isVerified: boolean;
  isDemo: boolean;
  avatarUrl: string;
  studentProfile: RoommatePreferences;
  university: { slug: string; shortName: string; name: LocalizedText } | null;
  cityName: LocalizedText;
  compatibility: { score: number; factors: CompatibilityFactor[] } | null;
  requestStatus: { id: string; status: string; direction: 'sent' | 'received' } | null;
}

export interface RoommateRequestItem {
  id: string;
  fromUserId: string;
  toUserId: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  compatibilityScore: number | null;
  direction: 'sent' | 'received';
  createdAt: string;
  updatedAt: string;
  otherUser: {
    id: string;
    fullName: string;
    isVerified: boolean;
    isDemo: boolean;
    universityShortName: string;
    studentProfile?: RoommatePreferences;
  } | null;
}

export interface ConversationItem {
  id: string;
  participantIds: [string, string];
  listingId?: string | null;
  lastMessageText: string;
  lastMessageAt: string;
  lastMessageSenderId: string;
  unreadCount: number;
  otherUser: {
    id: string;
    fullName: string;
    role: UserRole;
    isVerified: boolean;
    isDemo: boolean;
    isBlocked: boolean;
  } | null;
  listing: {
    id: string;
    title: LocalizedText;
    image: string;
    priceMonthlyUzs: number;
  } | null;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  imageUrl?: string | null;
  readBy: string[];
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: LocalizedText;
  body: LocalizedText;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface MetaPayload {
  cities: CityItem[];
  universities: UniversityItem[];
  amenities: string[];
  stats: {
    totalActiveListings: number;
    verifiedListings: number;
    totalStudents: number;
    totalDormitories: number;
    totalCities: number;
    totalUniversities: number;
  };
  settings: {
    allowNewRegistrations: boolean;
    maintenanceBanner: string;
    supportPhone: string;
    supportEmail: string;
    supportTelegram: string;
  };
}
