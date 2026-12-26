import { motion } from 'framer-motion';
import {
  Ban,
  Check,
  Flag,
  GraduationCap,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { RoommateCandidate } from '../types';
import { api, formatCompactUzs, getInitials, pickText } from '../lib/api';
import { Modal } from '../components/ui/Modal';

export function RoommatesPage() {
  const { lang, t, meta, user, navigate, toast, refreshAuth } = useApp();
  const [candidates, setCandidates] = useState<RoommateCandidate[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [university, setUniversity] = useState('');
  const [gender, setGender] = useState('any');
  const [smoking, setSmoking] = useState('');
  const [cleanliness, setCleanliness] = useState('');
  const [sleep, setSleep] = useState('');

  const [selected, setSelected] = useState<RoommateCandidate | null>(null);
  const [requestTarget, setRequestTarget] = useState<RoommateCandidate | null>(null);
  const [reqMessage, setReqMessage] = useState('');
  const [sending, setSending] = useState(false);

  const [reportTarget, setReportTarget] = useState<RoommateCandidate | null>(null);
  const [reportDetails, setReportDetails] = useState('');

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (city) params.set('city', city);
    if (university) params.set('university', university);
    if (gender && gender !== 'any') params.set('gender', gender);
    if (smoking) params.set('smoking', smoking);
    if (cleanliness) params.set('cleanliness', cleanliness);
    if (sleep) params.set('sleep', sleep);

    try {
      const res = await api<{ items: RoommateCandidate[] }>(`/api/roommates?${params.toString()}`);
      setCandidates(res.items);
    } catch {
      setCandidates([]);
    } finally {
      setLoading(false);
    }
  }, [q, city, university, gender, smoking, cleanliness, sleep]);

  useEffect(() => {
    const timer = window.setTimeout(loadCandidates, 160);
    return () => window.clearTimeout(timer);
  }, [loadCandidates]);

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!requestTarget) return;
    setSending(true);
    try {
      await api('/api/roommates/requests', {
        method: 'POST',
        body: JSON.stringify({
          toUserId: requestTarget.id,
          message: reqMessage.trim() || `Salom ${requestTarget.fullName}! Xonadosh bo‘lishni taklif qilaman.`,
        }),
      });
      toast(t.roommates.requestPending, 'success');
      setRequestTarget(null);
      setReqMessage('');
      loadCandidates();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleOpenChat = async (targetUserId: string) => {
    try {
      const res = await api<{ conversationId: string }>('/api/conversations', {
        method: 'POST',
        body: JSON.stringify({ targetUserId }),
      });
      navigate(`/messages?conv=${res.conversationId}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const handleBlock = async (candidate: RoommateCandidate) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      await api(`/api/users/${candidate.id}/block`, { method: 'POST' });
      toast(`${candidate.fullName} blocked`, 'info');
      await refreshAuth();
      loadCandidates();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportTarget) return;
    try {
      await api('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'user',
          targetId: reportTarget.id,
          reason: 'inappropriate_behavior',
          details: reportDetails.trim() || 'Reported from roommate directory',
        }),
      });
      toast(t.detail.reportSent, 'success');
      setReportTarget(null);
      setReportDetails('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const factorLabel = (key: string) => {
    const map: Record<string, string> = {
      budget: t.search.minPrice.replace('Min ', ''),
      city: t.search.city,
      university: t.search.university,
      cleanliness: t.roommates.cleanliness,
      sleep: t.roommates.sleepSchedule,
      smoking: t.roommates.smoking,
      study: t.roommates.studyHabit,
    };
    return map[key] || key;
  };

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {t.roommates.title}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">{t.roommates.subtitle}</p>
        </div>
        {!user?.studentProfile && (
          <button
            type="button"
            onClick={() => navigate(user ? '/dashboard' : '/auth')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-4 py-2.5 text-xs font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/20 transition-colors self-start"
          >
            <Sparkles className="h-4 w-4" />
            {t.roommates.loginForMatch}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card mb-8 grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-7">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.roommates.searchPlaceholder}
            className="h-10 w-full rounded-lg bg-[#0E1424] border border-slate-400/15 pl-9 pr-3 text-sm text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white"
        >
          <option value="">{t.hero.cityAny}</option>
          {(meta?.cities || []).map((c) => (
            <option key={c.id} value={c.slug}>{pickText(c.name, lang)}</option>
          ))}
        </select>
        <select
          value={university}
          onChange={(e) => setUniversity(e.target.value)}
          className="h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white"
        >
          <option value="">{t.search.university}</option>
          {(meta?.universities || []).map((u) => (
            <option key={u.id} value={u.slug}>{u.shortName}</option>
          ))}
        </select>
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white"
        >
          <option value="any">{t.labels.genderAny}</option>
          <option value="male">{t.labels.genderMale}</option>
          <option value="female">{t.labels.genderFemale}</option>
        </select>
        <select
          value={cleanliness}
          onChange={(e) => setCleanliness(e.target.value)}
          className="h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white"
        >
          <option value="">{t.roommates.cleanliness}</option>
          <option value="very_clean">{t.roommates.clean_very_clean}</option>
          <option value="tidy">{t.roommates.clean_tidy}</option>
          <option value="relaxed">{t.roommates.clean_relaxed}</option>
        </select>
        <select
          value={sleep}
          onChange={(e) => setSleep(e.target.value)}
          className="h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white"
        >
          <option value="">{t.roommates.sleepSchedule}</option>
          <option value="early_bird">{t.roommates.sleep_early_bird}</option>
          <option value="flexible">{t.roommates.sleep_flexible}</option>
          <option value="night_owl">{t.roommates.sleep_night_owl}</option>
        </select>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-card h-72 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : candidates.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-3">
          <Users className="h-10 w-10 text-[#64748B] mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">{t.roommates.emptyTitle}</h3>
          <p className="text-sm text-[#94A3B8]">{t.roommates.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {candidates.map((c, idx) => {
            const sp = c.studentProfile;
            const req = c.requestStatus;
            return (
              <motion.article
                key={c.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.38, delay: Math.min(idx * 0.05, 0.2) }}
                className="glass-card glass-card-hover flex flex-col rounded-2xl p-6"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] font-display text-sm font-bold text-white">
                      {getInitials(c.fullName)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-display text-base font-semibold text-white truncate">
                          {c.fullName}
                        </h3>
                        {c.isVerified && <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#94A3B8] truncate">
                        <GraduationCap className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                        <span>{c.university?.shortName || pickText(c.cityName, lang)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sp.courseYear}-kurs</span>
                        {c.isDemo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#64748B]">{t.labels.demo}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {c.compatibility && (
                    <button
                      type="button"
                      onClick={() => setSelected(c)}
                      className="text-right shrink-0 focus-ring rounded-lg p-1"
                    >
                      <div className="font-mono text-lg font-bold text-[#38BDF8] tabular-nums leading-none">
                        {c.compatibility.score}%
                      </div>
                      <div className="text-[10px] text-[#94A3B8] mt-0.5">{t.roommates.compatibility}</div>
                    </button>
                  )}
                </div>

                <p className="text-sm text-[#CBD5E1] leading-relaxed line-clamp-3 mb-4">
                  {sp.bio || sp.faculty}
                </p>

                <div className="grid grid-cols-2 gap-y-2 gap-x-3 border-y border-slate-400/12 py-3.5 text-xs mb-5">
                  <div>
                    <span className="text-[#64748B] block">{t.search.city}</span>
                    <span className="text-[#F8FAFC]">{pickText(c.cityName, lang)}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Budget</span>
                    <span className="font-mono text-[#F8FAFC] tabular-nums">
                      {formatCompactUzs(sp.budgetMin)}–{formatCompactUzs(sp.budgetMax)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">{t.roommates.cleanliness}</span>
                    <span className="text-[#F8FAFC]">{t.roommates[`clean_${sp.cleanliness}`]}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">{t.roommates.sleepSchedule}</span>
                    <span className="text-[#F8FAFC]">{t.roommates[`sleep_${sp.sleepSchedule}`]}</span>
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-2">
                  {req?.status === 'accepted' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenChat(c.id)}
                      className="btn-primary-gradient flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white"
                    >
                      <MessageSquare className="h-4 w-4" />
                      {t.roommates.openChat}
                    </button>
                  ) : req?.status === 'pending' ? (
                    <button
                      type="button"
                      disabled
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 py-2.5 text-xs font-semibold text-amber-200"
                    >
                      <Check className="h-4 w-4" />
                      {t.roommates.requestPending}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          navigate('/auth');
                          return;
                        }
                        setRequestTarget(c);
                      }}
                      className="btn-primary-gradient flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white"
                    >
                      <UserPlus className="h-4 w-4" />
                      {t.roommates.sendRequest}
                    </button>
                  )}

                  {c.compatibility && (
                    <button
                      type="button"
                      onClick={() => setSelected(c)}
                      title={t.roommates.breakdownTitle}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/15 bg-white/[0.03] text-[#38BDF8] hover:border-[#38BDF8]/40 transition-colors"
                    >
                      <Sparkles className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleBlock(c)}
                    title={t.roommates.blockUser}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/15 bg-white/[0.03] text-[#94A3B8] hover:text-rose-300 transition-colors"
                  >
                    <Ban className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        navigate('/auth');
                        return;
                      }
                      setReportTarget(c);
                    }}
                    title={t.roommates.reportUser}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/15 bg-white/[0.03] text-[#94A3B8] hover:text-amber-300 transition-colors"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Compatibility Breakdown Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t.roommates.breakdownTitle}
      >
        {selected?.compatibility && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-400/15 pb-4">
              <div>
                <div className="font-display text-lg font-semibold text-white">{selected.fullName}</div>
                <div className="text-xs text-[#94A3B8]">{selected.university?.shortName} · {selected.studentProfile.faculty}</div>
              </div>
              <div className="font-mono text-3xl font-bold text-[#38BDF8] tabular-nums">
                {selected.compatibility.score}%
              </div>
            </div>
            <div className="space-y-3">
              {selected.compatibility.factors.map((f) => (
                <div key={f.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1]">{factorLabel(f.key)}</span>
                    <span className="font-mono text-[#94A3B8] tabular-nums">
                      {f.score} / {f.maxScore}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${f.matched ? 'bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]' : 'bg-slate-500/70'}`}
                      style={{ width: `${(f.score / f.maxScore) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Send Request Modal */}
      <Modal
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title={requestTarget ? `${t.roommates.sendRequest}: ${requestTarget.fullName}` : ''}
      >
        <form onSubmit={handleSendRequest} className="space-y-4">
          <textarea
            rows={4}
            required
            value={reqMessage}
            onChange={(e) => setReqMessage(e.target.value)}
            placeholder="Salom! Qisqacha o‘zingiz haqingizda va rejangizni yozing..."
            className="w-full rounded-xl bg-[#0E1424] border border-slate-400/15 p-3 text-sm text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="btn-primary-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {t.labels.submit}
          </button>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        title={t.roommates.reportUser}
      >
        <form onSubmit={handleReport} className="space-y-4">
          <textarea
            rows={4}
            required
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Shikoyat sababini yozing..."
            className="w-full rounded-xl bg-[#0E1424] border border-slate-400/15 p-3 text-sm text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
          />
          <button
            type="submit"
            className="btn-primary-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white"
          >
            {t.labels.submit}
          </button>
        </form>
      </Modal>
    </div>
  );
}
