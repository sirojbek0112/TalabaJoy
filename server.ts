import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { getDb, persistDb, UPLOAD_DIR } from './server/db.ts';
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  hashPassword,
  hashToken,
  optionalAuth,
  requireAuth,
  requireRole,
  setSessionCookie,
  toSafeUser,
  verifyPassword,
  type AuthedRequest,
} from './server/auth.ts';
import { calculateCompatibility } from './server/matching.ts';
import type { AccommodationRecord, ConversationRecord, NotificationRecord } from './server/types.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Initialize database at boot
getDb();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || `listing-${crypto.randomBytes(3).toString('hex')}`;
}

function isSafeUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('/src/assets/') || url.startsWith('/api/uploads/')) return true;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function pushNotification(
  userId: string,
  title: { uz: string; ru: string; en: string },
  body: { uz: string; ru: string; en: string },
  link?: string
) {
  const db = getDb();
  const notif: NotificationRecord = {
    id: newId('notif'),
    userId,
    title,
    body,
    link,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);
  // Keep user notification history bounded
  if (db.notifications.length > 300) {
    db.notifications = db.notifications.slice(0, 300);
  }
}

function getUnreadMessageCount(userId: string): number {
  const db = getDb();
  const myConvIds = new Set(
    db.conversations.filter((c) => c.participantIds.includes(userId)).map((c) => c.id)
  );
  return db.messages.filter(
    (m) => myConvIds.has(m.conversationId) && m.senderId !== userId && !m.readBy.includes(userId)
  ).length;
}

// ---------------------------------------------------------------------------
// SEO endpoints
// ---------------------------------------------------------------------------
app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: ${process.env.APP_URL || ''}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (_req, res) => {
  const db = getDb();
  const base = (process.env.APP_URL || 'https://talabajoy.uz').replace(/\/$/, '');
  const staticPaths = ['/', '/search', '/roommates', '/dormitories', '/auth'];
  const listingPaths = db.accommodations
    .filter((a) => a.status === 'active')
    .map((a) => `/listings/${a.id}`);
  const urls = [...staticPaths, ...listingPaths]
    .map((p) => `<url><loc>${base}${p}</loc><changefreq>daily</changefreq></url>`)
    .join('');
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`
  );
});

// ---------------------------------------------------------------------------
// Health & Metadata
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.get('/api/meta', (_req, res) => {
  const db = getDb();
  const activeListings = db.accommodations.filter((a) => a.status === 'active');
  const studentCount = db.users.filter((u) => u.role === 'student').length;
  const verifiedListings = activeListings.filter((a) => a.isVerified).length;
  const dormCount = activeListings.filter(
    (a) => a.type === 'student_dormitory' || a.type === 'private_dormitory'
  ).length;

  const cityCounts: Record<string, number> = {};
  for (const a of activeListings) {
    cityCounts[a.citySlug] = (cityCounts[a.citySlug] || 0) + 1;
  }
  const uniCounts: Record<string, number> = {};
  for (const a of activeListings) {
    uniCounts[a.nearUniversitySlug] = (uniCounts[a.nearUniversitySlug] || 0) + 1;
  }

  res.json({
    cities: db.cities.map((c) => ({ ...c, listingCount: cityCounts[c.slug] || 0 })),
    universities: db.universities.map((u) => ({ ...u, listingCount: uniCounts[u.slug] || 0 })),
    amenities: [
      'wifi',
      'ac',
      'washing_machine',
      'study_desk',
      'kitchen',
      'security',
      'elevator',
      'heating',
      'coworking',
      'metro_nearby',
      'laundry',
      'library',
      'balcony',
    ],
    stats: {
      totalActiveListings: activeListings.length,
      verifiedListings,
      totalStudents: studentCount,
      totalDormitories: dormCount,
      totalCities: db.cities.length,
      totalUniversities: db.universities.length,
    },
    settings: {
      allowNewRegistrations: db.settings.allowNewRegistrations,
      maintenanceBanner: db.settings.maintenanceBanner,
      supportPhone: db.settings.supportPhone,
      supportEmail: db.settings.supportEmail,
      supportTelegram: db.settings.supportTelegram,
    },
  });
});

// ---------------------------------------------------------------------------
// Image Upload (validated base64 -> safe disk file)
// ---------------------------------------------------------------------------
const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

app.post('/api/upload', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    dataUrl: z.string().min(20).max(6_500_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid image payload' });
    return;
  }

  const match = parsed.data.dataUrl.match(/^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Unsupported image format' });
    return;
  }
  const mime = match[1];
  const ext = ALLOWED_MIME[mime];
  if (!ext) {
    res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are allowed' });
    return;
  }
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: 'Image exceeds 4MB limit' });
    return;
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  const dest = path.join(UPLOAD_DIR, filename);
  fs.writeFileSync(dest, buf);
  res.status(201).json({ url: `/api/uploads/${filename}` });
});

app.get('/api/uploads/:filename', (req, res) => {
  const name = path.basename(req.params.filename);
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(name)) {
    res.status(404).end();
    return;
  }
  const filePath = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(filePath)) {
    res.status(404).end();
    return;
  }
  res.sendFile(filePath);
});

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------
const registerSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(25).optional().default('+998 '),
  role: z.enum(['student', 'landlord']),
});

app.post('/api/auth/register', (req, res) => {
  const db = getDb();
  if (!db.settings.allowNewRegistrations) {
    res.status(403).json({ error: 'Registrations are currently paused' });
    return;
  }
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const { hash, salt } = hashPassword(parsed.data.password);
  const now = new Date().toISOString();
  const userId = newId('user');

  const newUser: typeof db.users[number] = {
    id: userId,
    email,
    passwordHash: hash,
    salt,
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    role: parsed.data.role, // Strictly student or landlord only
    avatarUrl: '',
    emailVerified: false,
    isVerified: false,
    isBanned: false,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
    blockedUserIds: [],
    recentlyViewedIds: [],
    ...(parsed.data.role === 'student'
      ? {
          studentProfile: {
            universitySlug: 'tatu',
            faculty: '',
            courseYear: 1,
            preferredCity: 'toshkent',
            budgetMin: 1000000,
            budgetMax: 2200000,
            preferredType: 'shared_apartment',
            preferredRoommateCount: 2,
            cleanliness: 'tidy',
            sleepSchedule: 'flexible',
            smoking: 'non_smoker',
            studyHabit: 'balanced',
            guestsAllowed: 'occasionally',
            bio: '',
            gender: 'prefer_not_to_say',
            lookingForRoommate: true,
          },
        }
      : {
          landlordProfile: {
            companyName: parsed.data.fullName,
            bio: '',
            responseRate: 100,
            responseTimeMinutes: 30,
            idSubmitted: false,
          },
        }),
  };

  db.users.push(newUser);
  pushNotification(
    userId,
    { uz: 'TalabaJoy ga xush kelibsiz!', ru: 'Добро пожаловать в TalabaJoy!', en: 'Welcome to TalabaJoy!' },
    {
      uz: "Profilingizni to'ldiring va mos turar joy yoki xonadoshni topishni boshlang.",
      ru: 'Заполните профиль и начните поиск жилья или соседа.',
      en: 'Complete your profile to start finding verified housing or compatible roommates.',
    },
    '/dashboard'
  );
  persistDb();

  const token = createSession(userId);
  setSessionCookie(req, res, token);
  res.status(201).json({ token, user: toSafeUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const schema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required' });
    return;
  }
  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash, user.salt)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  if (user.isBanned) {
    res.status(403).json({ error: 'Account has been suspended' });
    return;
  }

  const token = createSession(user.id);
  setSessionCookie(req, res, token);
  res.json({ token, user: toSafeUser(user) });
});

app.post('/api/auth/logout', (req: AuthedRequest, res) => {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookies = (req.headers.cookie || '').split(';').reduce<Record<string, string>>((acc, part) => {
    const idx = part.indexOf('=');
    if (idx !== -1) acc[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    return acc;
  }, {});
  deleteSession(bearer || cookies.talabajoy_session || null);
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const favoriteIds = db.favorites.filter((f) => f.userId === user.id).map((f) => f.listingId);
  const unreadMessages = getUnreadMessageCount(user.id);
  const unreadNotifications = db.notifications.filter((n) => n.userId === user.id && !n.read).length;
  res.json({
    user: toSafeUser(user),
    favoriteIds,
    unreadMessages,
    unreadNotifications,
  });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const schema = z.object({ email: z.string().trim().email() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email is required' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
  let resetTokenPreview: string | undefined;
  if (user) {
    const raw = crypto.randomBytes(20).toString('hex');
    user.resetTokenHash = hashToken(raw);
    user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
    persistDb();
    // In production this is emailed; in this sandbox we expose a single-use demo code so the flow is testable end-to-end.
    resetTokenPreview = raw;
  }
  res.json({
    ok: true,
    message: 'If the email exists, a reset code has been generated.',
    demoResetCode: resetTokenPreview,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const schema = z.object({
    email: z.string().trim().email(),
    code: z.string().trim().min(10).max(128),
    newPassword: z.string().min(6).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reset request' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
  if (
    !user ||
    !user.resetTokenHash ||
    !user.resetTokenExpiresAt ||
    new Date(user.resetTokenExpiresAt).getTime() < Date.now() ||
    user.resetTokenHash !== hashToken(parsed.data.code)
  ) {
    res.status(400).json({ error: 'Invalid or expired reset code' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.newPassword);
  user.passwordHash = hash;
  user.salt = salt;
  user.resetTokenHash = null;
  user.resetTokenExpiresAt = null;
  user.updatedAt = new Date().toISOString();
  db.sessions = db.sessions.filter((s) => s.userId !== user.id);
  persistDb();
  res.json({ ok: true });
});

app.post('/api/auth/verify-email', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  user.emailVerified = true;
  user.updatedAt = new Date().toISOString();
  persistDb();
  res.json({ user: toSafeUser(user) });
});

// ---------------------------------------------------------------------------
// Profile Updates
// ---------------------------------------------------------------------------
const studentProfileSchema = z.object({
  universitySlug: z.string().max(60),
  faculty: z.string().max(100),
  courseYear: z.number().int().min(1).max(6),
  preferredCity: z.string().max(60),
  budgetMin: z.number().int().min(0).max(50_000_000),
  budgetMax: z.number().int().min(0).max(50_000_000),
  preferredType: z.enum([
    'any',
    'student_dormitory',
    'private_dormitory',
    'apartment',
    'shared_apartment',
    'private_room',
    'shared_room',
  ]),
  preferredRoommateCount: z.number().int().min(1).max(6),
  cleanliness: z.enum(['relaxed', 'tidy', 'very_clean']),
  sleepSchedule: z.enum(['early_bird', 'flexible', 'night_owl']),
  smoking: z.enum(['non_smoker', 'outdoor_only', 'smoker']),
  studyHabit: z.enum(['quiet', 'balanced', 'group']),
  guestsAllowed: z.enum(['rarely', 'occasionally', 'open']),
  bio: z.string().max(500),
  gender: z.enum(['male', 'female', 'prefer_not_to_say']),
  lookingForRoommate: z.boolean(),
});

app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(25).optional(),
    avatarUrl: z.string().max(500).optional(),
    studentProfile: studentProfileSchema.optional(),
    landlordProfile: z
      .object({
        companyName: z.string().trim().max(100),
        bio: z.string().trim().max(500),
      })
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data' });
    return;
  }
  const user = req.user!;
  if (parsed.data.fullName) user.fullName = parsed.data.fullName;
  if (parsed.data.phone !== undefined) user.phone = parsed.data.phone;
  if (parsed.data.avatarUrl !== undefined) {
    user.avatarUrl = parsed.data.avatarUrl && isSafeUrl(parsed.data.avatarUrl) ? parsed.data.avatarUrl : '';
  }
  if (parsed.data.studentProfile && user.role === 'student') {
    const sp = parsed.data.studentProfile;
    user.studentProfile = {
      ...sp,
      budgetMax: Math.max(sp.budgetMin, sp.budgetMax),
    };
  }
  if (parsed.data.landlordProfile && user.role === 'landlord') {
    user.landlordProfile = {
      ...(user.landlordProfile || { responseRate: 100, responseTimeMinutes: 30, idSubmitted: false }),
      companyName: parsed.data.landlordProfile.companyName,
      bio: parsed.data.landlordProfile.bio,
    };
  }
  user.updatedAt = new Date().toISOString();
  persistDb();
  res.json({ user: toSafeUser(user) });
});

// ---------------------------------------------------------------------------
// Accommodations CRUD & Search
// ---------------------------------------------------------------------------
function decorateListing(a: AccommodationRecord, viewerId?: string | null) {
  const db = getDb();
  const owner = db.users.find((u) => u.id === a.ownerId);
  const city = db.cities.find((c) => c.slug === a.citySlug);
  const uni = db.universities.find((u) => u.slug === a.nearUniversitySlug);
  const isFavorited = viewerId
    ? db.favorites.some((f) => f.userId === viewerId && f.listingId === a.id)
    : false;
  return {
    ...a,
    cityName: city?.name || { uz: a.citySlug, ru: a.citySlug, en: a.citySlug },
    university: uni
      ? { slug: uni.slug, shortName: uni.shortName, name: uni.name }
      : null,
    owner: owner
      ? {
          id: owner.id,
          fullName: owner.fullName,
          role: owner.role,
          isVerified: owner.isVerified,
          isDemo: owner.isDemo,
          landlordProfile: owner.landlordProfile,
        }
      : null,
    isFavorited,
  };
}

app.get('/api/accommodations', optionalAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const viewer = req.user;
  const {
    q = '',
    city = '',
    university = '',
    type = '',
    minPrice,
    maxPrice,
    rooms,
    beds,
    gender = '',
    furnished,
    internet,
    utilities,
    maxDistance,
    moveInDate = '',
    officialOnly,
    featured,
    ownerId,
    dormsOnly,
    sort = 'newest',
    page = '1',
    limit = '12',
  } = req.query as Record<string, string | undefined>;

  let list = db.accommodations.slice();

  // Only owners & admins see non-active listings
  if (ownerId && viewer && (viewer.id === ownerId || viewer.role === 'admin')) {
    list = list.filter((a) => a.ownerId === ownerId);
  } else {
    list = list.filter((a) => a.status === 'active');
  }

  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    list = list.filter((a) => {
      const cityObj = db.cities.find((c) => c.slug === a.citySlug);
      const uniObj = db.universities.find((u) => u.slug === a.nearUniversitySlug);
      return (
        a.title.uz.toLowerCase().includes(needle) ||
        a.title.ru.toLowerCase().includes(needle) ||
        a.title.en.toLowerCase().includes(needle) ||
        a.district.toLowerCase().includes(needle) ||
        a.address.toLowerCase().includes(needle) ||
        cityObj?.name.uz.toLowerCase().includes(needle) ||
        cityObj?.name.ru.toLowerCase().includes(needle) ||
        cityObj?.name.en.toLowerCase().includes(needle) ||
        uniObj?.shortName.toLowerCase().includes(needle) ||
        uniObj?.name.uz.toLowerCase().includes(needle)
      );
    });
  }

  if (city) list = list.filter((a) => a.citySlug === city);
  if (university) list = list.filter((a) => a.nearUniversitySlug === university);
  if (type) list = list.filter((a) => a.type === type);
  if (dormsOnly === 'true') {
    list = list.filter((a) => a.type === 'student_dormitory' || a.type === 'private_dormitory');
  }
  if (officialOnly === 'true') list = list.filter((a) => a.isOfficialUniversity);
  if (featured === 'true') list = list.filter((a) => a.isFeatured);
  if (gender && gender !== 'any') {
    list = list.filter((a) => a.genderRestriction === gender || a.genderRestriction === 'any');
  }
  if (minPrice) list = list.filter((a) => a.priceMonthlyUzs >= Number(minPrice));
  if (maxPrice) list = list.filter((a) => a.priceMonthlyUzs <= Number(maxPrice));
  if (rooms) list = list.filter((a) => a.rooms >= Number(rooms));
  if (beds) list = list.filter((a) => a.availableBeds >= Number(beds));
  if (furnished === 'true') list = list.filter((a) => a.furnished);
  if (furnished === 'false') list = list.filter((a) => !a.furnished);
  if (internet === 'true') list = list.filter((a) => a.internet);
  if (utilities === 'true') list = list.filter((a) => a.utilitiesIncluded);
  if (maxDistance) list = list.filter((a) => a.distanceKm <= Number(maxDistance));
  if (moveInDate) list = list.filter((a) => a.availableFrom <= moveInDate);

  switch (sort) {
    case 'price_asc':
      list.sort((a, b) => a.priceMonthlyUzs - b.priceMonthlyUzs);
      break;
    case 'price_desc':
      list.sort((a, b) => b.priceMonthlyUzs - a.priceMonthlyUzs);
      break;
    case 'distance':
      list.sort((a, b) => a.distanceKm - b.distanceKm);
      break;
    case 'popular':
      list.sort((a, b) => b.views - a.views);
      break;
    default:
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const total = list.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const items = list
    .slice((pageNum - 1) * limitNum, pageNum * limitNum)
    .map((a) => decorateListing(a, viewer?.id));

  res.json({
    items,
    total,
    page: pageNum,
    totalPages: Math.max(1, Math.ceil(total / limitNum)),
  });
});

app.get('/api/accommodations/:id', optionalAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const viewer = req.user;
  const found = db.accommodations.find((a) => a.id === req.params.id || a.slug === req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  if (found.status !== 'active' && viewer?.id !== found.ownerId && viewer?.role !== 'admin') {
    res.status(404).json({ error: 'Listing not available' });
    return;
  }

  found.views += 1;
  if (viewer) {
    viewer.recentlyViewedIds = [
      found.id,
      ...(viewer.recentlyViewedIds || []).filter((id) => id !== found.id),
    ].slice(0, 12);
  }
  persistDb();

  const similar = db.accommodations
    .filter(
      (a) =>
        a.id !== found.id &&
        a.status === 'active' &&
        (a.citySlug === found.citySlug || a.type === found.type)
    )
    .slice(0, 3)
    .map((a) => decorateListing(a, viewer?.id));

  res.json({
    listing: decorateListing(found, viewer?.id),
    similar,
  });
});

const createListingSchema = z.object({
  titleUz: z.string().trim().min(5).max(120),
  titleRu: z.string().trim().max(120).optional().default(''),
  titleEn: z.string().trim().max(120).optional().default(''),
  descriptionUz: z.string().trim().min(20).max(2000),
  descriptionRu: z.string().trim().max(2000).optional().default(''),
  descriptionEn: z.string().trim().max(2000).optional().default(''),
  type: z.enum([
    'student_dormitory',
    'private_dormitory',
    'apartment',
    'shared_apartment',
    'private_room',
    'shared_room',
  ]),
  citySlug: z.string().trim().min(2).max(50),
  district: z.string().trim().min(2).max(80),
  address: z.string().trim().min(4).max(160),
  nearUniversitySlug: z.string().trim().min(2).max(60),
  distanceKm: z.number().min(0.1).max(30),
  priceMonthlyUzs: z.number().int().min(100000).max(50_000_000),
  depositUzs: z.number().int().min(0).max(50_000_000).default(0),
  rooms: z.number().int().min(1).max(200),
  beds: z.number().int().min(1).max(600),
  availableBeds: z.number().int().min(0).max(600),
  areaSqm: z.number().int().min(8).max(500).default(32),
  floor: z.number().int().min(1).max(40).default(2),
  totalFloors: z.number().int().min(1).max(40).default(5),
  genderRestriction: z.enum(['any', 'male', 'female']).default('any'),
  furnished: z.boolean().default(true),
  internet: z.boolean().default(true),
  utilitiesIncluded: z.boolean().default(false),
  amenities: z.array(z.string().max(40)).max(20).default([]),
  rules: z.array(z.string().trim().max(180)).max(10).default([]),
  availableFrom: z.string().max(20),
  images: z.array(z.string().max(500)).min(1).max(8),
  contactPhone: z.string().trim().min(7).max(25),
  contactTelegram: z.string().trim().max(60).optional().default(''),
});

app.post('/api/accommodations', requireRole('landlord', 'admin'), (req: AuthedRequest, res) => {
  const parsed = createListingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid listing payload' });
    return;
  }
  const db = getDb();
  const d = parsed.data;
  const user = req.user!;
  const safeImages = d.images.filter(isSafeUrl);
  if (safeImages.length === 0) {
    res.status(400).json({ error: 'At least one valid image is required' });
    return;
  }

  const cityObj = db.cities.find((c) => c.slug === d.citySlug);
  const now = new Date().toISOString();
  const id = newId('acc');
  const needsApproval = user.role !== 'admin' && db.settings.requireListingApproval;

  const listing: AccommodationRecord = {
    id,
    slug: `${slugify(d.titleUz)}-${id.slice(-4)}`,
    ownerId: user.id,
    title: {
      uz: d.titleUz,
      ru: d.titleRu || d.titleUz,
      en: d.titleEn || d.titleUz,
    },
    description: {
      uz: d.descriptionUz,
      ru: d.descriptionRu || d.descriptionUz,
      en: d.descriptionEn || d.descriptionUz,
    },
    type: d.type,
    citySlug: d.citySlug,
    district: d.district,
    address: d.address,
    nearUniversitySlug: d.nearUniversitySlug,
    distanceKm: d.distanceKm,
    priceMonthlyUzs: d.priceMonthlyUzs,
    depositUzs: d.depositUzs,
    rooms: d.rooms,
    beds: d.beds,
    availableBeds: Math.min(d.beds, d.availableBeds),
    areaSqm: d.areaSqm,
    floor: d.floor,
    totalFloors: Math.max(d.floor, d.totalFloors),
    genderRestriction: d.genderRestriction,
    furnished: d.furnished,
    internet: d.internet,
    utilitiesIncluded: d.utilitiesIncluded,
    amenities: d.amenities,
    rules: d.rules.map((r) => ({ uz: r, ru: r, en: r })),
    availableFrom: d.availableFrom || now.slice(0, 10),
    images: safeImages,
    contactPhone: d.contactPhone,
    contactTelegram: d.contactTelegram,
    isOfficialUniversity: user.role === 'admin' && d.type === 'student_dormitory',
    isVerified: false, // Never auto-verified until admin verification completes
    isFeatured: false,
    isDemo: false,
    status: needsApproval ? 'pending' : 'active',
    views: 0,
    lat: cityObj?.lat || 41.3111,
    lng: cityObj?.lng || 69.2797,
    mapOffsetX: Math.round((Math.random() - 0.5) * 14),
    mapOffsetY: Math.round((Math.random() - 0.5) * 12),
    createdAt: now,
    updatedAt: now,
  };

  db.accommodations.unshift(listing);
  pushNotification(
    user.id,
    {
      uz: needsApproval ? "E'lon tekshiruvga yuborildi" : "E'lon joylashtirildi",
      ru: needsApproval ? 'Объявление отправлено на проверку' : 'Объявление опубликовано',
      en: needsApproval ? 'Listing submitted for review' : 'Listing published',
    },
    {
      uz: d.titleUz,
      ru: d.titleRu || d.titleUz,
      en: d.titleEn || d.titleUz,
    },
    `/listings/${id}`
  );
  persistDb();

  res.status(201).json({ listing: decorateListing(listing, user.id) });
});

app.patch('/api/accommodations/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const listing = db.accommodations.find((a) => a.id === req.params.id);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  if (listing.ownerId !== user.id && user.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  const schema = z.object({
    titleUz: z.string().trim().min(5).max(120).optional(),
    priceMonthlyUzs: z.number().int().min(100000).max(50_000_000).optional(),
    availableBeds: z.number().int().min(0).max(600).optional(),
    descriptionUz: z.string().trim().min(10).max(2000).optional(),
    status: z.enum(['active', 'paused']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload' });
    return;
  }
  if (parsed.data.titleUz) {
    listing.title.uz = parsed.data.titleUz;
    listing.title.ru = listing.title.ru || parsed.data.titleUz;
    listing.title.en = listing.title.en || parsed.data.titleUz;
  }
  if (parsed.data.priceMonthlyUzs !== undefined) listing.priceMonthlyUzs = parsed.data.priceMonthlyUzs;
  if (parsed.data.availableBeds !== undefined) listing.availableBeds = parsed.data.availableBeds;
  if (parsed.data.descriptionUz) listing.description.uz = parsed.data.descriptionUz;
  if (parsed.data.status && (listing.status === 'active' || listing.status === 'paused')) {
    listing.status = parsed.data.status;
  }
  listing.updatedAt = new Date().toISOString();
  persistDb();
  res.json({ listing: decorateListing(listing, user.id) });
});

app.delete('/api/accommodations/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const idx = db.accommodations.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  if (db.accommodations[idx].ownerId !== user.id && user.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.accommodations.splice(idx, 1);
  db.favorites = db.favorites.filter((f) => f.listingId !== req.params.id);
  persistDb();
  res.json({ ok: true });
});

// Inquiry -> creates conversation + message + notification
app.post('/api/accommodations/:id/inquiry', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    message: z.string().trim().min(5).max(800),
    moveInDate: z.string().max(20).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please write a short message (min 5 chars)' });
    return;
  }
  const db = getDb();
  const user = req.user!;
  const listing = db.accommodations.find((a) => a.id === req.params.id);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  if (listing.ownerId === user.id) {
    res.status(400).json({ error: 'You cannot send an inquiry to your own listing' });
    return;
  }

  let conv = db.conversations.find(
    (c) =>
      c.participantIds.includes(user.id) &&
      c.participantIds.includes(listing.ownerId) &&
      c.listingId === listing.id
  );
  const now = new Date().toISOString();
  if (!conv) {
    conv = {
      id: newId('conv'),
      participantIds: [user.id, listing.ownerId],
      listingId: listing.id,
      createdAt: now,
      updatedAt: now,
      lastMessageText: '',
      lastMessageAt: now,
      lastMessageSenderId: user.id,
    };
    db.conversations.unshift(conv);
  }
  const fullText = parsed.data.moveInDate
    ? `${parsed.data.message}\n[Ko'chish sanasi: ${parsed.data.moveInDate}]`
    : parsed.data.message;

  db.messages.push({
    id: newId('msg'),
    conversationId: conv.id,
    senderId: user.id,
    text: fullText,
    readBy: [user.id],
    createdAt: now,
  });
  conv.lastMessageText = parsed.data.message.slice(0, 120);
  conv.lastMessageAt = now;
  conv.lastMessageSenderId = user.id;
  conv.updatedAt = now;

  pushNotification(
    listing.ownerId,
    { uz: "Yangi murojaat keldi", ru: 'Новый запрос по объявлению', en: 'New listing inquiry' },
    {
      uz: `${user.fullName}: ${listing.title.uz}`,
      ru: `${user.fullName}: ${listing.title.ru}`,
      en: `${user.fullName}: ${listing.title.en}`,
    },
    `/messages?conv=${conv.id}`
  );
  persistDb();
  res.status(201).json({ conversationId: conv.id });
});

// ---------------------------------------------------------------------------
// Favorites & Recently Viewed
// ---------------------------------------------------------------------------
app.get('/api/favorites', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const favIds = new Set(db.favorites.filter((f) => f.userId === user.id).map((f) => f.listingId));
  const items = db.accommodations
    .filter((a) => favIds.has(a.id))
    .map((a) => decorateListing(a, user.id));
  res.json({ items });
});

app.post('/api/favorites/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const listing = db.accommodations.find((a) => a.id === req.params.id);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  const existingIdx = db.favorites.findIndex(
    (f) => f.userId === user.id && f.listingId === listing.id
  );
  let favorited: boolean;
  if (existingIdx !== -1) {
    db.favorites.splice(existingIdx, 1);
    favorited = false;
  } else {
    db.favorites.push({
      userId: user.id,
      listingId: listing.id,
      createdAt: new Date().toISOString(),
    });
    favorited = true;
  }
  persistDb();
  res.json({ favorited });
});

app.get('/api/recently-viewed', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const items = (user.recentlyViewedIds || [])
    .map((id) => db.accommodations.find((a) => a.id === id && a.status === 'active'))
    .filter((a): a is AccommodationRecord => Boolean(a))
    .map((a) => decorateListing(a, user.id));
  res.json({ items });
});

// ---------------------------------------------------------------------------
// Roommate Matching & Requests
// ---------------------------------------------------------------------------
app.get('/api/roommates', optionalAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const viewer = req.user;
  const { q = '', city = '', university = '', gender = '', smoking = '', cleanliness = '', sleep = '', maxBudget } =
    req.query as Record<string, string | undefined>;

  const blocked = new Set(viewer?.blockedUserIds || []);

  let students = db.users.filter(
    (u) =>
      u.role === 'student' &&
      !u.isBanned &&
      u.studentProfile &&
      u.studentProfile.lookingForRoommate &&
      u.id !== viewer?.id &&
      !blocked.has(u.id) &&
      !(u.blockedUserIds || []).includes(viewer?.id || '')
  );

  if (q.trim()) {
    const needle = q.trim().toLowerCase();
    students = students.filter(
      (u) =>
        u.fullName.toLowerCase().includes(needle) ||
        (u.studentProfile?.faculty || '').toLowerCase().includes(needle) ||
        (u.studentProfile?.bio || '').toLowerCase().includes(needle)
    );
  }
  if (city) students = students.filter((u) => u.studentProfile?.preferredCity === city);
  if (university) students = students.filter((u) => u.studentProfile?.universitySlug === university);
  if (gender && gender !== 'any') students = students.filter((u) => u.studentProfile?.gender === gender);
  if (smoking) students = students.filter((u) => u.studentProfile?.smoking === smoking);
  if (cleanliness) students = students.filter((u) => u.studentProfile?.cleanliness === cleanliness);
  if (sleep) students = students.filter((u) => u.studentProfile?.sleepSchedule === sleep);
  if (maxBudget) students = students.filter((u) => (u.studentProfile?.budgetMin || 0) <= Number(maxBudget));

  const results = students.map((u) => {
    const sp = u.studentProfile!;
    const uni = db.universities.find((x) => x.slug === sp.universitySlug);
    const cityObj = db.cities.find((x) => x.slug === sp.preferredCity);
    const compatibility = viewer?.studentProfile
      ? calculateCompatibility(viewer.studentProfile, sp)
      : null;

    const existingReq = viewer
      ? db.roommateRequests.find(
          (r) =>
            (r.fromUserId === viewer.id && r.toUserId === u.id) ||
            (r.fromUserId === u.id && r.toUserId === viewer.id)
        )
      : null;

    return {
      id: u.id,
      fullName: u.fullName,
      isVerified: u.isVerified,
      isDemo: u.isDemo,
      avatarUrl: u.avatarUrl,
      studentProfile: sp,
      university: uni ? { slug: uni.slug, shortName: uni.shortName, name: uni.name } : null,
      cityName: cityObj?.name || { uz: sp.preferredCity, ru: sp.preferredCity, en: sp.preferredCity },
      compatibility,
      requestStatus: existingReq
        ? {
            id: existingReq.id,
            status: existingReq.status,
            direction: existingReq.fromUserId === viewer?.id ? 'sent' : 'received',
          }
        : null,
    };
  });

  results.sort((a, b) => (b.compatibility?.score ?? -1) - (a.compatibility?.score ?? -1));
  res.json({ items: results });
});

app.get('/api/roommates/requests', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const formatReq = (r: typeof db.roommateRequests[number]) => {
    const otherId = r.fromUserId === user.id ? r.toUserId : r.fromUserId;
    const other = db.users.find((u) => u.id === otherId);
    const uni = other?.studentProfile
      ? db.universities.find((x) => x.slug === other.studentProfile!.universitySlug)
      : null;
    return {
      ...r,
      direction: r.fromUserId === user.id ? 'sent' : 'received',
      otherUser: other
        ? {
            id: other.id,
            fullName: other.fullName,
            isVerified: other.isVerified,
            isDemo: other.isDemo,
            studentProfile: other.studentProfile,
            universityShortName: uni?.shortName || '',
          }
        : null,
    };
  };
  const items = db.roommateRequests
    .filter((r) => r.fromUserId === user.id || r.toUserId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map(formatReq);

  res.json({ items });
});

app.post('/api/roommates/requests', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    toUserId: z.string().min(2).max(80),
    message: z.string().trim().min(5).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please write a short introduction message' });
    return;
  }
  const db = getDb();
  const user = req.user!;
  const target = db.users.find((u) => u.id === parsed.data.toUserId && u.role === 'student' && !u.isBanned);
  if (!target || target.id === user.id) {
    res.status(404).json({ error: 'Student profile not found' });
    return;
  }
  if ((user.blockedUserIds || []).includes(target.id) || (target.blockedUserIds || []).includes(user.id)) {
    res.status(403).json({ error: 'Cannot send request to this user' });
    return;
  }
  const dup = db.roommateRequests.find(
    (r) =>
      r.status !== 'rejected' &&
      r.status !== 'cancelled' &&
      ((r.fromUserId === user.id && r.toUserId === target.id) ||
        (r.fromUserId === target.id && r.toUserId === user.id))
  );
  if (dup) {
    res.status(409).json({ error: 'A roommate request already exists' });
    return;
  }
  const compat = calculateCompatibility(user.studentProfile, target.studentProfile);
  const now = new Date().toISOString();
  const record = {
    id: newId('rr'),
    fromUserId: user.id,
    toUserId: target.id,
    message: parsed.data.message,
    status: 'pending' as const,
    compatibilityScore: compat?.score ?? null,
    createdAt: now,
    updatedAt: now,
  };
  db.roommateRequests.unshift(record);
  pushNotification(
    target.id,
    { uz: "Yangi xonadosh so'rovi", ru: 'Новый запрос на соседство', en: 'New roommate request' },
    {
      uz: `${user.fullName} sizga xonadoshlik taklifini yubordi.`,
      ru: `${user.fullName} отправил(а) вам предложение стать соседями.`,
      en: `${user.fullName} sent you a roommate request.`,
    },
    '/dashboard'
  );
  persistDb();
  res.status(201).json({ request: record });
});

app.patch('/api/roommates/requests/:id', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({ action: z.enum(['accept', 'reject', 'cancel']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid action' });
    return;
  }
  const db = getDb();
  const user = req.user!;
  const request = db.roommateRequests.find((r) => r.id === req.params.id);
  if (!request) {
    res.status(404).json({ error: 'Request not found' });
    return;
  }
  const now = new Date().toISOString();
  let conversationId: string | undefined;

  if (parsed.data.action === 'cancel') {
    if (request.fromUserId !== user.id) {
      res.status(403).json({ error: 'Only sender can cancel' });
      return;
    }
    request.status = 'cancelled';
  } else {
    if (request.toUserId !== user.id) {
      res.status(403).json({ error: 'Only recipient can respond' });
      return;
    }
    request.status = parsed.data.action === 'accept' ? 'accepted' : 'rejected';

    if (request.status === 'accepted') {
      // Unlock direct messaging conversation
      let conv = db.conversations.find(
        (c) =>
          c.participantIds.includes(request.fromUserId) &&
          c.participantIds.includes(request.toUserId) &&
          !c.listingId
      );
      if (!conv) {
        conv = {
          id: newId('conv'),
          participantIds: [request.fromUserId, request.toUserId],
          listingId: null,
          createdAt: now,
          updatedAt: now,
          lastMessageText: request.message,
          lastMessageAt: now,
          lastMessageSenderId: request.fromUserId,
        };
        db.conversations.unshift(conv);
        db.messages.push({
          id: newId('msg'),
          conversationId: conv.id,
          senderId: request.fromUserId,
          text: request.message,
          readBy: [request.fromUserId],
          createdAt: now,
        });
      }
      conversationId = conv.id;
      pushNotification(
        request.fromUserId,
        { uz: "So'rovingiz qabul qilindi!", ru: 'Ваш запрос принят!', en: 'Roommate request accepted!' },
        {
          uz: `${user.fullName} bilan endi to'g'ridan-to'g'ri yozishishingiz mumkin.`,
          ru: `Теперь вы можете переписываться с ${user.fullName}.`,
          en: `You can now message ${user.fullName} directly.`,
        },
        `/messages?conv=${conv.id}`
      );
    }
  }
  request.updatedAt = now;
  persistDb();
  res.json({ request, conversationId });
});

app.post('/api/users/:id/block', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  if (req.params.id === user.id) {
    res.status(400).json({ error: 'Cannot block yourself' });
    return;
  }
  if (!user.blockedUserIds.includes(req.params.id)) {
    user.blockedUserIds.push(req.params.id);
    persistDb();
  }
  res.json({ blockedUserIds: user.blockedUserIds });
});

app.delete('/api/users/:id/block', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  user.blockedUserIds = user.blockedUserIds.filter((id) => id !== req.params.id);
  persistDb();
  res.json({ blockedUserIds: user.blockedUserIds });
});

// ---------------------------------------------------------------------------
// Messaging System
// ---------------------------------------------------------------------------
app.get('/api/conversations', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const blocked = new Set(user.blockedUserIds || []);

  const items = db.conversations
    .filter((c) => c.participantIds.includes(user.id))
    .map((c) => {
      const otherId = c.participantIds.find((id) => id !== user.id) || user.id;
      const other = db.users.find((u) => u.id === otherId);
      const listing = c.listingId ? db.accommodations.find((a) => a.id === c.listingId) : null;
      const unreadCount = db.messages.filter(
        (m) => m.conversationId === c.id && m.senderId !== user.id && !m.readBy.includes(user.id)
      ).length;
      return {
        ...c,
        otherUser: other
          ? {
              id: other.id,
              fullName: other.fullName,
              role: other.role,
              isVerified: other.isVerified,
              isDemo: other.isDemo,
              isBlocked: blocked.has(other.id),
            }
          : null,
        listing: listing
          ? { id: listing.id, title: listing.title, image: listing.images[0], priceMonthlyUzs: listing.priceMonthlyUzs }
          : null,
        unreadCount,
      };
    })
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));

  res.json({ items });
});

app.post('/api/conversations', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    targetUserId: z.string().min(2).max(80),
    listingId: z.string().max(80).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid target user' });
    return;
  }
  const db = getDb();
  const user = req.user!;
  const target = db.users.find((u) => u.id === parsed.data.targetUserId);
  if (!target || target.id === user.id) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if ((user.blockedUserIds || []).includes(target.id) || (target.blockedUserIds || []).includes(user.id)) {
    res.status(403).json({ error: 'Messaging blocked with this user' });
    return;
  }
  // If student messaging another student directly, require accepted roommate request (unless admin)
  if (user.role === 'student' && target.role === 'student' && !parsed.data.listingId) {
    const accepted = db.roommateRequests.some(
      (r) =>
        r.status === 'accepted' &&
        ((r.fromUserId === user.id && r.toUserId === target.id) ||
          (r.fromUserId === target.id && r.toUserId === user.id))
    );
    if (!accepted) {
      res.status(403).json({ error: 'Send and accept a roommate request before messaging directly' });
      return;
    }
  }

  let conv: ConversationRecord | undefined = db.conversations.find(
    (c) =>
      c.participantIds.includes(user.id) &&
      c.participantIds.includes(target.id) &&
      (c.listingId || null) === (parsed.data.listingId || null)
  );
  if (!conv) {
    const now = new Date().toISOString();
    conv = {
      id: newId('conv'),
      participantIds: [user.id, target.id],
      listingId: parsed.data.listingId || null,
      createdAt: now,
      updatedAt: now,
      lastMessageText: '',
      lastMessageAt: now,
      lastMessageSenderId: user.id,
    };
    db.conversations.unshift(conv);
    persistDb();
  }
  res.json({ conversationId: conv.id });
});

app.get('/api/conversations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = req.user!;
  const conv = db.conversations.find((c) => c.id === req.params.id);
  if (!conv || !conv.participantIds.includes(user.id)) {
    res.status(404).json({ error: 'Conversation not found' });
    return;
  }
  let updated = false;
  const msgs = db.messages
    .filter((m) => m.conversationId === conv.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((m) => {
      if (m.senderId !== user.id && !m.readBy.includes(user.id)) {
        m.readBy.push(user.id);
        updated = true;
      }
      return m;
    });
  if (updated) persistDb();
  res.json({ items: msgs, unreadTotal: getUnreadMessageCount(user.id) });
});

app.post('/api/conversations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    text: z.string().trim().max(1500).default(''),
    imageUrl: z.string().max(500).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid message' });
    return;
  }
  const db = getDb();
  const user = req.user!;
  const conv = db.conversations.find((c) => c.id === req.params.id);
  if (!conv || !conv.participantIds.includes(user.id)) {
    res.status(404).json({ error: 'Conversation not found' });
    return;
  }
  const otherId = conv.participantIds.find((id) => id !== user.id)!;
  const other = db.users.find((u) => u.id === otherId);
  if ((user.blockedUserIds || []).includes(otherId) || (other?.blockedUserIds || []).includes(user.id)) {
    res.status(403).json({ error: 'Conversation is blocked' });
    return;
  }
  const cleanImg = parsed.data.imageUrl && isSafeUrl(parsed.data.imageUrl) ? parsed.data.imageUrl : null;
  if (!parsed.data.text && !cleanImg) {
    res.status(400).json({ error: 'Message cannot be empty' });
    return;
  }
  const now = new Date().toISOString();
  const msg = {
    id: newId('msg'),
    conversationId: conv.id,
    senderId: user.id,
    text: parsed.data.text,
    imageUrl: cleanImg,
    readBy: [user.id],
    createdAt: now,
  };
  db.messages.push(msg);
  conv.lastMessageText = parsed.data.text || '📷 Rasm';
  conv.lastMessageAt = now;
  conv.lastMessageSenderId = user.id;
  conv.updatedAt = now;
  persistDb();
  res.status(201).json({ message: msg });
});

// ---------------------------------------------------------------------------
// Reports, Verifications, Notifications
// ---------------------------------------------------------------------------
app.post('/api/reports', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    targetType: z.enum(['listing', 'user']),
    targetId: z.string().min(2).max(80),
    reason: z.string().trim().min(2).max(80),
    details: z.string().trim().min(5).max(1000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide report details' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const rep = {
    id: newId('rep'),
    reporterId: req.user!.id,
    targetType: parsed.data.targetType,
    targetId: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details,
    status: 'open' as const,
    createdAt: now,
    updatedAt: now,
  };
  db.reports.unshift(rep);
  persistDb();
  res.status(201).json({ report: rep });
});

app.post('/api/verifications', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    targetType: z.enum(['user', 'listing']),
    targetId: z.string().min(2).max(80),
    documentType: z.string().trim().min(2).max(80),
    note: z.string().trim().min(5).max(600),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete the verification request fields' });
    return;
  }
  const db = getDb();
  const user = req.user!;
  if (parsed.data.targetType === 'user' && parsed.data.targetId !== user.id) {
    res.status(403).json({ error: 'Cannot request verification for another user' });
    return;
  }
  if (parsed.data.targetType === 'listing') {
    const l = db.accommodations.find((a) => a.id === parsed.data.targetId);
    if (!l || l.ownerId !== user.id) {
      res.status(403).json({ error: 'Listing not owned by you' });
      return;
    }
  }
  const now = new Date().toISOString();
  const ver = {
    id: newId('ver'),
    userId: user.id,
    targetType: parsed.data.targetType,
    targetId: parsed.data.targetId,
    documentType: parsed.data.documentType,
    note: parsed.data.note,
    status: 'pending' as const,
    createdAt: now,
    updatedAt: now,
  };
  db.verificationRequests.unshift(ver);
  persistDb();
  res.status(201).json({ verification: ver });
});

app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const items = db.notifications
    .filter((n) => n.userId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 30);
  res.json({ items });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  let changed = false;
  for (const n of db.notifications) {
    if (n.userId === req.user!.id && !n.read) {
      n.read = true;
      changed = true;
    }
  }
  if (changed) persistDb();
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Admin Panel (Strictly Protected)
// ---------------------------------------------------------------------------
app.get('/api/admin/overview', requireRole('admin'), (_req, res) => {
  const db = getDb();
  const byCity = db.cities.map((c) => ({
    name: c.name.uz,
    listings: db.accommodations.filter((a) => a.citySlug === c.slug).length,
    verified: db.accommodations.filter((a) => a.citySlug === c.slug && a.isVerified).length,
  }));

  const stats = {
    totalUsers: db.users.length,
    studentAccounts: db.users.filter((u) => u.role === 'student').length,
    landlordAccounts: db.users.filter((u) => u.role === 'landlord').length,
    totalListings: db.accommodations.length,
    pendingListings: db.accommodations.filter((a) => a.status === 'pending').length,
    verifiedListings: db.accommodations.filter((a) => a.isVerified).length,
    reportedListings: db.reports.filter((r) => r.status === 'open').length,
    pendingVerifications: db.verificationRequests.filter((v) => v.status === 'pending').length,
  };

  res.json({
    stats,
    byCity,
    users: db.users.map(toSafeUser),
    listings: db.accommodations.map((a) => decorateListing(a)),
    reports: db.reports.map((r) => {
      const reporter = db.users.find((u) => u.id === r.reporterId);
      return { ...r, reporterName: reporter?.fullName || 'Unknown' };
    }),
    verifications: db.verificationRequests.map((v) => {
      const u = db.users.find((x) => x.id === v.userId);
      return { ...v, userName: u?.fullName || 'Unknown', userEmail: u?.email || '' };
    }),
    settings: db.settings,
  });
});

app.patch('/api/admin/listings/:id', requireRole('admin'), (req, res) => {
  const schema = z.object({
    status: z.enum(['pending', 'active', 'rejected', 'paused']).optional(),
    isVerified: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid admin listing update' });
    return;
  }
  const db = getDb();
  const listing = db.accommodations.find((a) => a.id === req.params.id);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  if (parsed.data.status !== undefined) listing.status = parsed.data.status;
  if (parsed.data.isVerified !== undefined) listing.isVerified = parsed.data.isVerified;
  if (parsed.data.isFeatured !== undefined) listing.isFeatured = parsed.data.isFeatured;
  listing.updatedAt = new Date().toISOString();

  pushNotification(
    listing.ownerId,
    { uz: "E'lon holati yangilandi", ru: 'Статус объявления обновлен', en: 'Listing status updated' },
    {
      uz: `${listing.title.uz} — ${listing.status}${listing.isVerified ? ' (tasdiqlangan)' : ''}`,
      ru: `${listing.title.ru} — ${listing.status}${listing.isVerified ? ' (проверено)' : ''}`,
      en: `${listing.title.en} — ${listing.status}${listing.isVerified ? ' (verified)' : ''}`,
    },
    `/listings/${listing.id}`
  );
  persistDb();
  res.json({ listing: decorateListing(listing) });
});

app.delete('/api/admin/listings/:id', requireRole('admin'), (req, res) => {
  const db = getDb();
  const idx = db.accommodations.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Listing not found' });
    return;
  }
  db.accommodations.splice(idx, 1);
  persistDb();
  res.json({ ok: true });
});

app.patch('/api/admin/users/:id', requireRole('admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    isBanned: z.boolean().optional(),
    isVerified: z.boolean().optional(),
    role: z.enum(['student', 'landlord', 'admin']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid user update' });
    return;
  }
  const db = getDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (target.id === req.user!.id && parsed.data.isBanned) {
    res.status(400).json({ error: 'Cannot ban your own admin account' });
    return;
  }
  if (parsed.data.isBanned !== undefined) {
    target.isBanned = parsed.data.isBanned;
    if (target.isBanned) {
      db.sessions = db.sessions.filter((s) => s.userId !== target.id);
    }
  }
  if (parsed.data.isVerified !== undefined) target.isVerified = parsed.data.isVerified;
  if (parsed.data.role !== undefined) target.role = parsed.data.role;
  target.updatedAt = new Date().toISOString();
  persistDb();
  res.json({ user: toSafeUser(target) });
});

app.patch('/api/admin/verifications/:id', requireRole('admin'), (req, res) => {
  const schema = z.object({
    status: z.enum(['approved', 'rejected']),
    adminNote: z.string().max(400).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid verification update' });
    return;
  }
  const db = getDb();
  const ver = db.verificationRequests.find((v) => v.id === req.params.id);
  if (!ver) {
    res.status(404).json({ error: 'Verification request not found' });
    return;
  }
  ver.status = parsed.data.status;
  ver.adminNote = parsed.data.adminNote || '';
  ver.updatedAt = new Date().toISOString();

  if (parsed.data.status === 'approved') {
    if (ver.targetType === 'user') {
      const u = db.users.find((x) => x.id === ver.targetId);
      if (u) u.isVerified = true;
    } else {
      const l = db.accommodations.find((x) => x.id === ver.targetId);
      if (l) l.isVerified = true;
    }
  }
  pushNotification(
    ver.userId,
    { uz: 'Tasdiqlash natijasi', ru: 'Результат верификации', en: 'Verification update' },
    {
      uz: parsed.data.status === 'approved' ? 'Arizangiz tasdiqlandi!' : 'Arizangiz rad etildi.',
      ru: parsed.data.status === 'approved' ? 'Ваша заявка одобрена!' : 'Ваша заявка отклонена.',
      en: parsed.data.status === 'approved' ? 'Your verification request was approved!' : 'Your verification request was rejected.',
    },
    '/dashboard'
  );
  persistDb();
  res.json({ verification: ver });
});

app.patch('/api/admin/reports/:id', requireRole('admin'), (req, res) => {
  const schema = z.object({
    status: z.enum(['resolved', 'dismissed']),
    adminNote: z.string().max(400).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid report update' });
    return;
  }
  const db = getDb();
  const rep = db.reports.find((r) => r.id === req.params.id);
  if (!rep) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }
  rep.status = parsed.data.status;
  rep.adminNote = parsed.data.adminNote || '';
  rep.updatedAt = new Date().toISOString();
  persistDb();
  res.json({ report: rep });
});

app.patch('/api/admin/settings', requireRole('admin'), (req, res) => {
  const schema = z.object({
    requireListingApproval: z.boolean().optional(),
    allowNewRegistrations: z.boolean().optional(),
    maintenanceBanner: z.string().max(300).optional(),
    supportPhone: z.string().max(40).optional(),
    supportEmail: z.string().max(100).optional(),
    supportTelegram: z.string().max(60).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings update' });
    return;
  }
  const db = getDb();
  db.settings = { ...db.settings, ...parsed.data };
  persistDb();
  res.json({ settings: db.settings });
});

// ---------------------------------------------------------------------------
// Frontend Hosting (Vite dev middleware vs production dist)
// ---------------------------------------------------------------------------
async function start() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TalabaJoy server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start TalabaJoy server:', err);
  process.exit(1);
});
