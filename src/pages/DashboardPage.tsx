import {
  Bell,
  Building2,
  Check,
  Clock,
  Heart,
  LayoutDashboard,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type {
  DecoratedListing,
  NotificationItem,
  RoommatePreferences,
  RoommateRequestItem,
} from '../types';
import { api, formatDateShort, formatUzs, getInitials, pickText } from '../lib/api';
import { ListingCard } from '../components/ui/ListingCard';

export function DashboardPage() {
  const { lang, t, meta, user, navigate, toast, refreshAuth } = useApp();
  const [tab, setTab] = useState<
    'overview' | 'saved' | 'requests' | 'recent' | 'listings' | 'profile' | 'verify' | 'notifications'
  >('overview');

  const [saved, setSaved] = useState<DecoratedListing[]>([]);
  const [recent, setRecent] = useState<DecoratedListing[]>([]);
  const [myListings, setMyListings] = useState<DecoratedListing[]>([]);
  const [requests, setRequests] = useState<RoommateRequestItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [sp, setSp] = useState<RoommatePreferences | null>(user?.studentProfile || null);
  const [companyName, setCompanyName] = useState(user?.landlordProfile?.companyName || '');
  const [landlordBio, setLandlordBio] = useState(user?.landlordProfile?.bio || '');

  // Verification form
  const [docType, setDocType] = useState('id_passport');
  const [verNote, setVerNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setPhone(user.phone);
    setSp(user.studentProfile || null);
    setCompanyName(user.landlordProfile?.companyName || '');
    setLandlordBio(user.landlordProfile?.bio || '');
  }, [user]);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [favRes, recRes, notRes] = await Promise.all([
        api<{ items: DecoratedListing[] }>('/api/favorites'),
        api<{ items: DecoratedListing[] }>('/api/recently-viewed'),
        api<{ items: NotificationItem[] }>('/api/notifications'),
      ]);
      setSaved(favRes.items);
      setRecent(recRes.items);
      setNotifications(notRes.items);

      if (user.role === 'student') {
        const reqRes = await api<{ items: RoommateRequestItem[] }>('/api/roommates/requests');
        setRequests(reqRes.items);
      }
      if (user.role === 'landlord' || user.role === 'admin') {
        const listRes = await api<{ items: DecoratedListing[] }>(
          `/api/accommodations?ownerId=${user.id}&limit=50`
        );
        setMyListings(listRes.items);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <LayoutDashboard className="h-10 w-10 text-[#A78BFA] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">{t.nav.dashboard}</h1>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="btn-primary-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
        >
          {t.nav.login}
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          phone,
          ...(user.role === 'student' && sp ? { studentProfile: sp } : {}),
          ...(user.role === 'landlord' ? { landlordProfile: { companyName, bio: landlordBio } } : {}),
        }),
      });
      await refreshAuth();
      toast(t.dashboard.profileSaved, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestAction = async (id: string, action: 'accept' | 'reject' | 'cancel') => {
    try {
      const res = await api<{ conversationId?: string }>(`/api/roommates/requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      toast('Updated', 'success');
      await loadData();
      if (res.conversationId) {
        navigate(`/messages?conv=${res.conversationId}`);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const toggleListingStatus = async (listing: DecoratedListing) => {
    const next = listing.status === 'active' ? 'paused' : 'active';
    try {
      await api(`/api/accommodations/${listing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      loadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const deleteListing = async (id: string) => {
    try {
      await api(`/api/accommodations/${id}`, { method: 'DELETE' });
      toast('Deleted', 'info');
      loadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const handleVerifyEmail = async () => {
    try {
      await api('/api/auth/verify-email', { method: 'POST' });
      await refreshAuth();
      toast('Email verified', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/verifications', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'user',
          targetId: user.id,
          documentType: docType,
          note: verNote.trim() || 'Verification requested via dashboard',
        }),
      });
      setVerNote('');
      toast(t.dashboard.pendingStatus, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const markAllRead = async () => {
    await api('/api/notifications/read-all', { method: 'POST' });
    await refreshAuth();
    loadData();
  };

  const tabs = [
    { key: 'overview' as const, label: t.dashboard.tabOverview, icon: LayoutDashboard },
    { key: 'saved' as const, label: t.dashboard.tabSaved, icon: Heart },
    ...(user.role === 'student'
      ? [{ key: 'requests' as const, label: t.dashboard.tabRequests, icon: Users }]
      : []),
    ...(user.role === 'landlord' || user.role === 'admin'
      ? [{ key: 'listings' as const, label: t.dashboard.tabListings, icon: Building2 }]
      : []),
    { key: 'recent' as const, label: t.dashboard.tabRecent, icon: Clock },
    { key: 'profile' as const, label: t.dashboard.tabProfile, icon: User },
    { key: 'verify' as const, label: t.dashboard.tabVerify, icon: ShieldCheck },
    { key: 'notifications' as const, label: t.dashboard.tabNotifications, icon: Bell },
  ];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="glass-card mb-8 flex flex-col gap-5 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] font-display text-lg font-bold text-white">
            {getInitials(user.fullName)}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">{user.fullName}</h1>
              {user.isVerified && <ShieldCheck className="h-5 w-5 text-emerald-400" />}
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">
              {user.email} · {user.role.toUpperCase()}
              {user.isDemo ? ` · ${t.labels.demo}` : ''}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {(user.role === 'landlord' || user.role === 'admin') && (
            <button
              type="button"
              onClick={() => navigate('/create-listing')}
              className="btn-primary-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              {t.nav.createListing}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/messages')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-400/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white hover:border-[#8B5CF6]/50 transition-colors"
          >
            <MessageSquare className="h-4 w-4 text-[#38BDF8]" />
            {t.nav.messages}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <aside className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors text-left ${
                tab === key
                  ? 'bg-[#8B5CF6]/20 text-white border border-[#8B5CF6]/35'
                  : 'text-[#94A3B8] hover:bg-white/[0.04] hover:text-white border border-transparent'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </aside>

        <div className="lg:col-span-9">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="glass-card rounded-2xl p-5">
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">{saved.length}</div>
                  <div className="text-xs text-[#94A3B8] mt-1">{t.dashboard.tabSaved}</div>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">
                    {user.role === 'student' ? requests.length : myListings.length}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1">
                    {user.role === 'student' ? t.dashboard.tabRequests : t.dashboard.tabListings}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-5 col-span-2 sm:col-span-1">
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">{recent.length}</div>
                  <div className="text-xs text-[#94A3B8] mt-1">{t.dashboard.tabRecent}</div>
                </div>
              </div>
              {saved.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-semibold text-white mb-4">{t.dashboard.tabSaved}</h2>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {saved.slice(0, 2).map((l) => <ListingCard key={l.id} listing={l} />)}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'saved' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {saved.length === 0 ? (
                <div className="sm:col-span-2 glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
                  {t.search.emptyTitle}
                </div>
              ) : (
                saved.map((l) => <ListingCard key={l.id} listing={l} />)
              )}
            </div>
          )}

          {tab === 'recent' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {recent.length === 0 ? (
                <div className="sm:col-span-2 glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
                  {t.search.emptyTitle}
                </div>
              ) : (
                recent.map((l) => <ListingCard key={l.id} listing={l} />)
              )}
            </div>
          )}

          {tab === 'requests' && (
            <div className="space-y-4">
              {requests.length === 0 ? (
                <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
                  {t.roommates.emptyTitle}
                </div>
              ) : (
                requests.map((r) => (
                  <div key={r.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-semibold text-white">{r.otherUser?.fullName}</span>
                        <span className="text-xs text-[#94A3B8]">
                          · {r.direction === 'sent' ? 'Sent' : 'Received'}
                          {r.compatibilityScore !== null ? ` · ${r.compatibilityScore}%` : ''}
                        </span>
                        <span className={`text-xs font-medium ${
                          r.status === 'accepted' ? 'text-emerald-400' : r.status === 'pending' ? 'text-amber-300' : 'text-[#94A3B8]'
                        }`}>
                          · {r.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#CBD5E1]">{r.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.direction === 'received' && r.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRequestAction(r.id, 'accept')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                          >
                            <Check className="h-3.5 w-3.5" /> {t.dashboard.accept}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestAction(r.id, 'reject')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-400/30 px-3 py-1.5 text-xs font-semibold text-rose-300"
                          >
                            <X className="h-3.5 w-3.5" /> {t.dashboard.reject}
                          </button>
                        </>
                      )}
                      {r.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => navigate('/messages')}
                          className="btn-primary-gradient rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white"
                        >
                          {t.roommates.openChat}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'listings' && (
            <div className="space-y-4">
              {myListings.length === 0 ? (
                <div className="glass-card rounded-2xl p-10 text-center space-y-4">
                  <p className="text-sm text-[#94A3B8]">{t.search.emptyTitle}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/create-listing')}
                    className="btn-primary-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    {t.nav.createListing}
                  </button>
                </div>
              ) : (
                myListings.map((l) => (
                  <div key={l.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/listings/${l.id}`)}
                        className="font-display text-base font-semibold text-white hover:text-[#A78BFA] text-left truncate block"
                      >
                        {pickText(l.title, lang)}
                      </button>
                      <div className="text-xs text-[#94A3B8] mt-1">
                        <span className="font-mono text-[#CBD5E1] tabular-nums">{formatUzs(l.priceMonthlyUzs, lang)}</span>
                        {' · '}
                        <span className={l.status === 'active' ? 'text-emerald-400' : l.status === 'pending' ? 'text-amber-300' : 'text-[#94A3B8]'}>
                          {l.status}
                        </span>
                        {l.isVerified && <span className="text-emerald-400"> · {t.labels.verified}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(l.status === 'active' || l.status === 'paused') && (
                        <button
                          type="button"
                          onClick={() => toggleListingStatus(l)}
                          className="rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs text-white hover:border-[#8B5CF6]/50"
                        >
                          {l.status === 'active' ? t.dashboard.pause : t.dashboard.activate}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteListing(l.id)}
                        className="rounded-lg border border-rose-400/25 p-2 text-rose-300 hover:bg-rose-500/15"
                        aria-label={t.dashboard.delete}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">{t.auth.fullName}</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">{t.auth.phone}</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm font-mono text-white"
                  />
                </div>
              </div>

              {user.role === 'student' && sp && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-400/12">
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.city}</label>
                      <select
                        value={sp.preferredCity}
                        onChange={(e) => setSp({ ...sp, preferredCity: e.target.value })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
                      >
                        {(meta?.cities || []).map((c) => (
                          <option key={c.id} value={c.slug}>{pickText(c.name, lang)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.university}</label>
                      <select
                        value={sp.universitySlug}
                        onChange={(e) => setSp({ ...sp, universitySlug: e.target.value })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
                      >
                        {(meta?.universities || []).map((u) => (
                          <option key={u.id} value={u.slug}>{u.shortName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">Faculty</label>
                      <input
                        value={sp.faculty}
                        onChange={(e) => setSp({ ...sp, faculty: e.target.value })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.minPrice}</label>
                      <input
                        type="number"
                        value={sp.budgetMin}
                        onChange={(e) => setSp({ ...sp, budgetMin: Number(e.target.value) })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.maxPrice}</label>
                      <input
                        type="number"
                        value={sp.budgetMax}
                        onChange={(e) => setSp({ ...sp, budgetMax: Number(e.target.value) })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.roommates.cleanliness}</label>
                      <select
                        value={sp.cleanliness}
                        onChange={(e) => setSp({ ...sp, cleanliness: e.target.value as RoommatePreferences['cleanliness'] })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
                      >
                        <option value="relaxed">{t.roommates.clean_relaxed}</option>
                        <option value="tidy">{t.roommates.clean_tidy}</option>
                        <option value="very_clean">{t.roommates.clean_very_clean}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.roommates.sleepSchedule}</label>
                      <select
                        value={sp.sleepSchedule}
                        onChange={(e) => setSp({ ...sp, sleepSchedule: e.target.value as RoommatePreferences['sleepSchedule'] })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
                      >
                        <option value="early_bird">{t.roommates.sleep_early_bird}</option>
                        <option value="flexible">{t.roommates.sleep_flexible}</option>
                        <option value="night_owl">{t.roommates.sleep_night_owl}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.roommates.smoking}</label>
                      <select
                        value={sp.smoking}
                        onChange={(e) => setSp({ ...sp, smoking: e.target.value as RoommatePreferences['smoking'] })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
                      >
                        <option value="non_smoker">{t.roommates.smoke_non_smoker}</option>
                        <option value="outdoor_only">{t.roommates.smoke_outdoor_only}</option>
                        <option value="smoker">{t.roommates.smoke_smoker}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1.5">{t.roommates.studyHabit}</label>
                      <select
                        value={sp.studyHabit}
                        onChange={(e) => setSp({ ...sp, studyHabit: e.target.value as RoommatePreferences['studyHabit'] })}
                        className="h-10 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
                      >
                        <option value="quiet">{t.roommates.study_quiet}</option>
                        <option value="balanced">{t.roommates.study_balanced}</option>
                        <option value="group">{t.roommates.study_group}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1.5">Bio</label>
                    <textarea
                      rows={3}
                      value={sp.bio}
                      onChange={(e) => setSp({ ...sp, bio: e.target.value })}
                      className="w-full rounded-xl bg-[#0E1424] border border-slate-400/15 p-3 text-sm text-white"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm text-[#CBD5E1]">
                    <input
                      type="checkbox"
                      checked={sp.lookingForRoommate}
                      onChange={(e) => setSp({ ...sp, lookingForRoommate: e.target.checked })}
                      className="h-4 w-4 accent-[#8B5CF6]"
                    />
                    <span>Show my profile in roommate matching</span>
                  </label>
                </>
              )}

              {user.role === 'landlord' && (
                <div className="space-y-4 pt-3 border-t border-slate-400/12">
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1.5">Company / Residence Name</label>
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-1.5">Bio</label>
                    <textarea
                      rows={3}
                      value={landlordBio}
                      onChange={(e) => setLandlordBio(e.target.value)}
                      className="w-full rounded-xl bg-[#0E1424] border border-slate-400/15 p-3 text-sm text-white"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="btn-primary-gradient rounded-xl px-6 py-3 text-sm font-semibold text-white"
              >
                {t.dashboard.saveProfile}
              </button>
            </form>
          )}

          {tab === 'verify' && (
            <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-400/12 pb-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    {user.isVerified ? t.dashboard.verifiedStatus : t.dashboard.pendingStatus}
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    Email: {user.emailVerified ? 'Verified' : 'Unverified'}
                  </p>
                </div>
                {!user.emailVerified && (
                  <button
                    type="button"
                    onClick={handleVerifyEmail}
                    className="rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-2 text-xs font-semibold text-[#38BDF8]"
                  >
                    {t.dashboard.verifyEmail}
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmitVerification} className="space-y-4">
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white"
                >
                  <option value="id_passport">Passport / ID Card</option>
                  <option value="student_id">Student ID</option>
                  <option value="property_doc">Property Ownership Document</option>
                </select>
                <textarea
                  rows={3}
                  required
                  value={verNote}
                  onChange={(e) => setVerNote(e.target.value)}
                  placeholder="Provide verification details for the moderator..."
                  className="w-full rounded-xl bg-[#0E1424] border border-slate-400/15 p-3 text-sm text-white"
                />
                <button
                  type="submit"
                  className="btn-primary-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
                >
                  {t.dashboard.requestVerify}
                </button>
              </form>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-[#A78BFA] hover:text-white"
                >
                  {t.dashboard.markAllRead}
                </button>
              </div>
              {notifications.length === 0 ? (
                <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
                  No notifications
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`glass-card rounded-2xl p-5 flex items-start justify-between gap-4 ${
                      !n.read ? 'border-[#8B5CF6]/40' : ''
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{pickText(n.title, lang)}</div>
                      <p className="text-xs text-[#94A3B8] mt-1">{pickText(n.body, lang)}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B] shrink-0">
                      {formatDateShort(n.createdAt, lang)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
