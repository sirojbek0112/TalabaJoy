import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type { SafeUser, UserRecord, UserRole } from './types.ts';
import { getDb, persistDb } from './db.ts';

export const SESSION_COOKIE = 'talabajoy_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function toSafeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    isVerified: user.isVerified,
    isBanned: user.isBanned,
    isDemo: user.isDemo,
    createdAt: user.createdAt,
    blockedUserIds: user.blockedUserIds || [],
    studentProfile: user.studentProfile,
    landlordProfile: user.landlordProfile,
  };
}

export function createSession(userId: string): string {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  // Prune expired sessions opportunistically
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now.getTime());

  db.sessions.push({
    token: tokenHash,
    userId,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });
  persistDb();
  return rawToken;
}

export function deleteSession(rawToken: string | null): void {
  if (!rawToken) return;
  const db = getDb();
  const tokenHash = hashToken(rawToken);
  const prevLen = db.sessions.length;
  db.sessions = db.sessions.filter((s) => s.token !== tokenHash);
  if (db.sessions.length !== prevLen) {
    persistDb();
  }
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: isSecure ? 'none' : 'lax',
    secure: isSecure,
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: isSecure ? 'none' : 'lax',
    secure: isSecure,
    path: '/',
  });
}

function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

export function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer && bearer.length <= 256) return bearer;
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE]) return cookies[SESSION_COOKIE];
  return null;
}

export interface AuthedRequest extends Request {
  user?: UserRecord;
  sessionToken?: string | null;
}

export function resolveSessionUser(req: AuthedRequest): UserRecord | null {
  const rawToken = extractToken(req);
  if (!rawToken) return null;
  const db = getDb();
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  const session = db.sessions.find((s) => s.token === tokenHash);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= now) {
    db.sessions = db.sessions.filter((s) => s.token !== tokenHash);
    persistDb();
    return null;
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.isBanned) return null;
  req.sessionToken = rawToken;
  return user;
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const user = resolveSessionUser(req);
  if (user) req.user = user;
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = resolveSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const user = resolveSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }
    req.user = user;
    next();
  };
}
