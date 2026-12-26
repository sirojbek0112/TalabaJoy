import { Building2, Info, MapPin, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { DecoratedListing } from '../types';
import { api, formatUzs, pickText } from '../lib/api';
import { SmartImage } from '../components/ui/SmartImage';

export function DormitoriesPage() {
  const { lang, t, meta, navigate } = useApp();
  const [dorms, setDorms] = useState<DecoratedListing[]>([]);
  const [tab, setTab] = useState<'all' | 'official' | 'private'>('all');
  const [university, setUniversity] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ dormsOnly: 'true', limit: '30' });
    if (university) params.set('university', university);
    if (tab === 'official') params.set('officialOnly', 'true');
    api<{ items: DecoratedListing[] }>(`/api/accommodations?${params.toString()}`)
      .then((res) => {
        const filtered =
          tab === 'private' ? res.items.filter((d) => !d.isOfficialUniversity) : res.items;
        setDorms(filtered);
      })
      .catch(() => setDorms([]))
      .finally(() => setLoading(false));
  }, [tab, university]);

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          {t.dorms.title}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#94A3B8]">{t.dorms.subtitle}</p>
        <p className="mt-3 flex items-center gap-2 text-xs text-[#38BDF8]">
          <Info className="h-4 w-4 shrink-0" />
          <span>{t.dorms.officialNotice}</span>
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl border border-slate-400/15 bg-[#121A2B] p-1">
          {[
            { key: 'all' as const, label: t.labels.all },
            { key: 'official' as const, label: t.dorms.officialTab },
            { key: 'private' as const, label: t.dorms.privateTab },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                tab === item.key ? 'bg-[#8B5CF6] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <select
          value={university}
          onChange={(e) => setUniversity(e.target.value)}
          className="h-10 rounded-xl border border-slate-400/15 bg-[#121A2B] px-3.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
        >
          <option value="">{t.search.university} ({t.labels.all})</option>
          {(meta?.universities || []).map((u) => (
            <option key={u.id} value={u.slug}>{u.shortName} — {pickText(u.name, lang)}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="glass-card h-80 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : dorms.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-sm text-[#94A3B8]">
          {t.search.emptyTitle}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {dorms.map((d) => {
            const totalCap = d.totalCapacity || d.beds;
            const occupied = Math.max(0, totalCap - d.availableBeds);
            const occPct = totalCap > 0 ? Math.min(100, Math.round((occupied / totalCap) * 100)) : 0;

            return (
              <article
                key={d.id}
                onClick={() => navigate(`/listings/${d.id}`)}
                className="group glass-card glass-card-hover overflow-hidden rounded-3xl cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[16/9] overflow-hidden">
                  <SmartImage
                    src={d.images[0]}
                    alt={pickText(d.title, lang)}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B14]/85 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
                    <div>
                      <div className="text-xs font-medium text-[#38BDF8]">
                        {d.isOfficialUniversity ? t.dorms.officialTab : t.dorms.privateTab}
                        {d.isDemo ? ` · ${t.labels.demo}` : ''}
                      </div>
                      <h2 className="font-display text-xl font-bold text-white mt-0.5">
                        {pickText(d.title, lang)}
                      </h2>
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6 gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
                      {pickText(d.cityName, lang)} · {d.university?.shortName} ({d.distanceKm} {t.labels.kmToUni})
                    </span>
                    {d.isVerified && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {t.labels.verified}
                      </span>
                    )}
                  </div>

                  {/* Capacity progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5E1] inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[#A78BFA]" />
                        {t.dorms.capacity}
                      </span>
                      <span className="font-mono text-white tabular-nums">
                        {d.availableBeds} / {totalCap}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]"
                        style={{ width: `${occPct}%` }}
                      />
                    </div>
                  </div>

                  {d.roomTypeBreakdown && d.roomTypeBreakdown.length > 0 && (
                    <div className="space-y-2 border-t border-slate-400/12 pt-4">
                      {d.roomTypeBreakdown.map((rt, i) => (
                        <div key={i} className="flex items-center justify-between text-xs">
                          <span className="text-[#CBD5E1]">{pickText(rt.label, lang)}</span>
                          <span className="font-mono text-[#A78BFA] tabular-nums">
                            {formatUzs(rt.monthlyUzs, lang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-slate-400/12 pt-4">
                    <span className="font-mono text-xl font-bold text-white tabular-nums">
                      {formatUzs(d.priceMonthlyUzs, lang)}{' '}
                      <span className="font-sans text-xs font-normal text-[#94A3B8]">{t.labels.perMonth}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#A78BFA] group-hover:text-white transition-colors">
                      {t.labels.viewDetails}
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
