import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BedDouble,
  Building2,
  Calendar,
  Check,
  Eye,
  Flag,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { DecoratedListing } from '../types';
import { api, formatUzs, getInitials, pickText } from '../lib/api';
import { SmartImage } from '../components/ui/SmartImage';
import { ListingCard } from '../components/ui/ListingCard';
import { Modal } from '../components/ui/Modal';

export function ListingDetailPage({ id }: { id: string }) {
  const { lang, t, navigate, user, favoriteIds, toggleFavorite, toast } = useApp();
  const [listing, setListing] = useState<DecoratedListing | null>(null);
  const [similar, setSimilar] = useState<DecoratedListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);

  const [inquiryMsg, setInquiryMsg] = useState('');
  const [moveInDate, setMoveInDate] = useState('');
  const [sending, setSending] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('misleading_info');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    setLoading(true);
    setActiveImg(0);
    api<{ listing: DecoratedListing; similar: DecoratedListing[] }>(`/api/accommodations/${id}`)
      .then((res) => {
        setListing(res.listing);
        setSimilar(res.similar);
      })
      .catch(() => setListing(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-pulse space-y-6">
        <div className="h-8 w-40 rounded bg-white/[0.06]" />
        <div className="aspect-[16/7] rounded-3xl bg-white/[0.05]" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">{t.search.emptyTitle}</h1>
        <button
          type="button"
          onClick={() => navigate('/search')}
          className="btn-primary-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
        >
          {t.nav.search}
        </button>
      </div>
    );
  }

  const title = pickText(listing.title, lang);
  const favorited = favoriteIds.has(listing.id) || listing.isFavorited;

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    setSending(true);
    try {
      const res = await api<{ conversationId: string }>(`/api/accommodations/${listing.id}/inquiry`, {
        method: 'POST',
        body: JSON.stringify({
          message: inquiryMsg.trim() || t.detail.inquiryPlaceholder,
          moveInDate: moveInDate || undefined,
        }),
      });
      toast(t.detail.inquirySent, 'success');
      navigate(`/messages?conv=${res.conversationId}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      await api('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'listing',
          targetId: listing.id,
          reason: reportReason,
          details: reportDetails.trim() || 'Reported from listing detail page',
        }),
      });
      toast(t.detail.reportSent, 'success');
      setReportOpen(false);
      setReportDetails('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={() => navigate('/search')}
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.labels.back}
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleFavorite(listing.id)}
            className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors ${
              favorited
                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                : 'border-slate-400/15 bg-[#121A2B] text-white hover:border-[#8B5CF6]/50'
            }`}
          >
            <Heart className={`h-4 w-4 ${favorited ? 'fill-current' : ''}`} />
            {favorited ? t.labels.saved : t.labels.save}
          </button>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-400/15 bg-[#121A2B] px-3.5 text-xs text-[#94A3B8] hover:text-rose-300 hover:border-rose-400/30 transition-colors"
          >
            <Flag className="h-4 w-4" />
            <span className="hidden sm:inline">{t.detail.reportListing}</span>
          </button>
        </div>
      </div>

      {/* Gallery */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 mb-10">
        <div className="lg:col-span-9 relative aspect-[16/10] overflow-hidden rounded-3xl border border-slate-400/15 bg-[#0E1424]">
          <motion.div
            key={activeImg}
            initial={{ opacity: 0.4, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="h-full w-full"
          >
            <SmartImage
              src={listing.images[activeImg]}
              alt={title}
              loading="eager"
              className="h-full w-full object-cover"
            />
          </motion.div>
        </div>

        <div className="lg:col-span-3 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-visible">
          {listing.images.map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              onClick={() => setActiveImg(i)}
              className={`relative aspect-[16/10] lg:flex-1 w-36 lg:w-full shrink-0 overflow-hidden rounded-2xl border-2 transition-all ${
                i === activeImg ? 'border-[#8B5CF6]' : 'border-transparent opacity-65 hover:opacity-100'
              }`}
            >
              <SmartImage src={img} alt={`${title} ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      {/* Main Content + Booking Panel */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-3">
              <span className="font-medium text-[#A78BFA]">{t.types[listing.type]}</span>
              <span aria-hidden="true">·</span>
              <span>{pickText(listing.cityName, lang)}, {listing.district}</span>
              {listing.isOfficialUniversity && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#38BDF8] font-medium">{t.labels.official}</span>
                </>
              )}
              {listing.isVerified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {t.labels.verified}
                  </span>
                </>
              )}
              {listing.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#64748B]">{t.labels.demo}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Eye className="h-3.5 w-3.5" /> {listing.views} {t.detail.views}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="mt-2.5 flex items-center gap-2 text-sm text-[#94A3B8]">
              <MapPin className="h-4 w-4 text-[#38BDF8]" />
              <span>{listing.address}</span>
              {listing.university && (
                <span>
                  — {listing.university.shortName} ({listing.distanceKm} {t.labels.kmToUni})
                </span>
              )}
            </p>
          </div>

          {/* Specs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: Building2, label: t.search.minRooms.replace(' (min)', ''), value: `${listing.rooms} ${t.labels.rooms}` },
              { icon: BedDouble, label: t.labels.availableBeds, value: `${listing.availableBeds} / ${listing.beds}` },
              { icon: Maximize2, label: t.detail.area, value: `${listing.areaSqm} m²` },
              { icon: Layers, label: t.detail.floor, value: `${listing.floor} / ${listing.totalFloors}` },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="glass-card rounded-2xl p-4">
                <Icon className="h-4 w-4 text-[#A78BFA] mb-2" />
                <div className="font-mono text-base font-semibold text-white tabular-nums">{value}</div>
                <div className="text-xs text-[#94A3B8] mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {/* Description */}
          <div className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">{t.detail.description}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
              {pickText(listing.description, lang)}
            </p>
          </div>

          {/* Dormitory room types & application instructions */}
          {listing.roomTypeBreakdown && listing.roomTypeBreakdown.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-white">{t.detail.roomTypes}</h2>
              <div className="divide-y divide-slate-400/12 rounded-2xl border border-slate-400/15 bg-[#121A2B]/70">
                {listing.roomTypeBreakdown.map((rt, i) => (
                  <div key={i} className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
                    <div>
                      <div className="font-medium text-white">{pickText(rt.label, lang)}</div>
                      <div className="text-xs text-[#94A3B8]">
                        <span className="font-mono tabular-nums">{rt.bedsAvailable}</span> {t.labels.availableBeds}
                      </div>
                    </div>
                    <div className="font-mono text-base font-semibold text-[#A78BFA] tabular-nums">
                      {formatUzs(rt.monthlyUzs, lang)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {listing.applicationInstructions && (
            <div className="glass-card rounded-2xl p-6 space-y-2">
              <h3 className="font-display text-base font-semibold text-[#38BDF8]">
                {t.detail.applicationInfo}
              </h3>
              <p className="text-sm leading-relaxed text-[#CBD5E1]">
                {pickText(listing.applicationInstructions, lang)}
              </p>
            </div>
          )}

          {/* Amenities */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">{t.detail.amenities}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {listing.amenities.map((a) => (
                <div key={a} className="flex items-center gap-2.5 rounded-xl bg-white/[0.03] border border-slate-400/10 px-4 py-3 text-sm text-[#E2E8F0]">
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{t.amenities[a] || a}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rules */}
          {listing.rules.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-white">{t.detail.rules}</h2>
              <ul className="space-y-2 text-sm text-[#CBD5E1]">
                {listing.rules.map((r, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#8B5CF6] shrink-0" />
                    <span>{pickText(r, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Sticky Inquiry Panel */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-6 shadow-2xl">
            <div className="border-b border-slate-400/12 pb-5">
              <div className="font-mono text-3xl font-bold text-white tabular-nums">
                {formatUzs(listing.priceMonthlyUzs, lang)}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-[#94A3B8]">
                <span>{t.labels.perMonth}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.detail.deposit}:{' '}
                  <span className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatUzs(listing.depositUzs, lang)}
                  </span>
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
                <span>{listing.furnished ? t.labels.furnished : t.labels.unfurnished}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {listing.genderRestriction === 'male'
                    ? t.labels.genderMale
                    : listing.genderRestriction === 'female'
                    ? t.labels.genderFemale
                    : t.labels.genderAny}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-[#38BDF8]" />
                  {listing.availableFrom}
                </span>
              </div>
            </div>

            {/* Landlord Card */}
            {listing.owner && (
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-sm font-bold text-white">
                  {getInitials(listing.owner.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-white truncate">
                      {listing.owner.fullName}
                    </span>
                    {listing.owner.isVerified && (
                      <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    {t.detail.landlord}
                    {listing.owner.landlordProfile
                      ? ` · ${listing.owner.landlordProfile.responseRate}%`
                      : ''}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs text-[#CBD5E1]">
              <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.03] px-3.5 py-2.5">
                <Phone className="h-4 w-4 text-[#A78BFA]" />
                <span className="font-mono tabular-nums">{listing.contactPhone}</span>
              </div>
              {listing.contactTelegram && (
                <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.03] px-3.5 py-2.5">
                  <Send className="h-4 w-4 text-[#38BDF8]" />
                  <span>{listing.contactTelegram}</span>
                </div>
              )}
            </div>

            {/* Inquiry Form */}
            <form onSubmit={handleInquiry} className="space-y-3 pt-2 border-t border-slate-400/12">
              <label className="block text-xs font-medium text-[#94A3B8]">{t.search.moveInDate}</label>
              <input
                type="date"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white focus:border-[#8B5CF6] focus:outline-none"
              />
              <textarea
                rows={3}
                value={inquiryMsg}
                onChange={(e) => setInquiryMsg(e.target.value)}
                placeholder={t.detail.inquiryPlaceholder}
                className="w-full rounded-xl bg-[#0E1424] border border-slate-400/15 p-3 text-sm text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none resize-none"
              />
              <button
                type="submit"
                disabled={sending || listing.ownerId === user?.id}
                className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                <MessageSquare className="h-4 w-4" />
                {user ? t.detail.sendInquiry : t.detail.loginToContact}
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* Similar */}
      {similar.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-2xl font-bold text-white mb-8">{t.detail.similar}</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {similar.map((s, idx) => (
              <ListingCard key={s.id} listing={s} index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title={t.detail.reportListing}>
        <form onSubmit={handleReport} className="space-y-4">
          <select
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="w-full h-11 rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white"
          >
            <option value="misleading_info">Noto‘g‘ri ma‘lumot / Misleading info</option>
            <option value="price_mismatch">Narx mos kelmaydi / Price mismatch</option>
            <option value="scam_suspected">Shubhali taklif / Suspected scam</option>
            <option value="already_rented">Band qilingan / Already rented</option>
          </select>
          <textarea
            rows={4}
            required
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Muammo tafsilotlarini yozing..."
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
