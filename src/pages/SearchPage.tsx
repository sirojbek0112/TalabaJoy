import { AnimatePresence, motion } from 'framer-motion';
import {
  Grid2x2,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { AccommodationType, DecoratedListing } from '../types';
import { api, pickText } from '../lib/api';
import { ListingCard } from '../components/ui/ListingCard';
import { InteractiveMap } from '../components/ui/InteractiveMap';

const TYPES: AccommodationType[] = [
  'student_dormitory',
  'private_dormitory',
  'apartment',
  'shared_apartment',
  'private_room',
  'shared_room',
];

export function SearchPage() {
  const { lang, t, meta, route } = useApp();
  const initialParams = new URLSearchParams(route.split('?')[1] || '');

  const [q, setQ] = useState(initialParams.get('q') || '');
  const [city, setCity] = useState(initialParams.get('city') || '');
  const [university, setUniversity] = useState(initialParams.get('university') || '');
  const [type, setType] = useState(initialParams.get('type') || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [rooms, setRooms] = useState('');
  const [beds, setBeds] = useState('');
  const [gender, setGender] = useState('any');
  const [furnished, setFurnished] = useState('');
  const [internet, setInternet] = useState(false);
  const [utilities, setUtilities] = useState(false);
  const [officialOnly, setOfficialOnly] = useState(false);
  const [maxDistance, setMaxDistance] = useState('');
  const [moveInDate, setMoveInDate] = useState('');
  const [sort, setSort] = useState(initialParams.get('sort') || 'newest');
  const [page, setPage] = useState(1);

  const [view, setView] = useState<'grid' | 'list' | 'map'>('grid');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<DecoratedListing[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (city) params.set('city', city);
    if (university) params.set('university', university);
    if (type) params.set('type', type);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (rooms) params.set('rooms', rooms);
    if (beds) params.set('beds', beds);
    if (gender && gender !== 'any') params.set('gender', gender);
    if (furnished) params.set('furnished', furnished);
    if (internet) params.set('internet', 'true');
    if (utilities) params.set('utilities', 'true');
    if (officialOnly) params.set('officialOnly', 'true');
    if (maxDistance) params.set('maxDistance', maxDistance);
    if (moveInDate) params.set('moveInDate', moveInDate);
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', view === 'map' ? '30' : '9');

    try {
      const res = await api<{ items: DecoratedListing[]; total: number; totalPages: number }>(
        `/api/accommodations?${params.toString()}`
      );
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    q, city, university, type, minPrice, maxPrice, rooms, beds,
    gender, furnished, internet, utilities, officialOnly, maxDistance,
    moveInDate, sort, page, view,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(fetchResults, 180);
    return () => window.clearTimeout(timer);
  }, [fetchResults]);

  const resetFilters = () => {
    setQ('');
    setCity('');
    setUniversity('');
    setType('');
    setMinPrice('');
    setMaxPrice('');
    setRooms('');
    setBeds('');
    setGender('any');
    setFurnished('');
    setInternet(false);
    setUtilities(false);
    setOfficialOnly(false);
    setMaxDistance('');
    setMoveInDate('');
    setSort('newest');
    setPage(1);
  };

  const FilterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-white">{t.search.filters}</h3>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-white transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t.labels.reset}
        </button>
      </div>

      <div className="space-y-3.5 text-sm">
        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.city}</label>
          <select
            value={city}
            onChange={(e) => { setCity(e.target.value); setPage(1); }}
            className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="">{t.hero.cityAny}</option>
            {(meta?.cities || []).map((c) => (
              <option key={c.id} value={c.slug}>{pickText(c.name, lang)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.university}</label>
          <select
            value={university}
            onChange={(e) => { setUniversity(e.target.value); setPage(1); }}
            className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="">{t.labels.all}</option>
            {(meta?.universities || []).map((u) => (
              <option key={u.id} value={u.slug}>{u.shortName} — {pickText(u.name, lang)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.type}</label>
          <select
            value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
            className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="">{t.hero.typeAny}</option>
            {TYPES.map((tp) => (
              <option key={tp} value={tp}>{t.types[tp]}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.minPrice}</label>
            <input
              type="number"
              value={minPrice}
              onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
              placeholder="300 000"
              className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs font-mono text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.maxPrice}</label>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
              placeholder="5 000 000"
              className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs font-mono text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.minRooms}</label>
            <input
              type="number"
              min="1"
              value={rooms}
              onChange={(e) => { setRooms(e.target.value); setPage(1); }}
              placeholder="1+"
              className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs font-mono text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.minBeds}</label>
            <input
              type="number"
              min="1"
              value={beds}
              onChange={(e) => { setBeds(e.target.value); setPage(1); }}
              placeholder="1+"
              className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs font-mono text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.gender}</label>
          <select
            value={gender}
            onChange={(e) => { setGender(e.target.value); setPage(1); }}
            className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="any">{t.labels.genderAny}</option>
            <option value="male">{t.labels.genderMale}</option>
            <option value="female">{t.labels.genderFemale}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">{t.labels.furnished}</label>
          <select
            value={furnished}
            onChange={(e) => { setFurnished(e.target.value); setPage(1); }}
            className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="">{t.labels.all}</option>
            <option value="true">{t.labels.furnished}</option>
            <option value="false">{t.labels.unfurnished}</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.maxDistance}</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={maxDistance}
              onChange={(e) => { setMaxDistance(e.target.value); setPage(1); }}
              placeholder="5 km"
              className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs font-mono text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.moveInDate}</label>
            <input
              type="date"
              value={moveInDate}
              onChange={(e) => { setMoveInDate(e.target.value); setPage(1); }}
              className="w-full h-10 rounded-lg bg-[#0E1424] border border-slate-400/15 px-2.5 text-xs text-white focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-400/12">
          {[
            { checked: internet, set: setInternet, label: t.labels.internet },
            { checked: utilities, set: setUtilities, label: t.labels.utilitiesIncluded },
            { checked: officialOnly, set: setOfficialOnly, label: t.search.officialOnly },
          ].map((chk) => (
            <label key={chk.label} className="flex items-center gap-2.5 text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={chk.checked}
                onChange={(e) => { chk.set(e.target.checked); setPage(1); }}
                className="h-4 w-4 rounded border-slate-500 bg-[#0E1424] accent-[#8B5CF6]"
              />
              <span>{chk.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col gap-5 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {t.search.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            <span className="font-mono text-white tabular-nums">{total}</span> {t.search.results}
          </p>
        </div>

        {/* Search bar + Controls */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder={t.hero.searchPlaceholder}
              className="h-11 w-full rounded-xl bg-[#121A2B] border border-slate-400/15 pl-10 pr-4 text-sm text-white placeholder-[#64748B] focus:border-[#8B5CF6] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex h-11 items-center gap-2 rounded-xl border border-slate-400/15 bg-[#121A2B] px-4 text-sm font-medium text-white"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#A78BFA]" />
              {t.search.filters}
            </button>

            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              className="h-11 rounded-xl border border-slate-400/15 bg-[#121A2B] px-3.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            >
              <option value="newest">{t.search.sortNewest}</option>
              <option value="price_asc">{t.search.sortPriceAsc}</option>
              <option value="price_desc">{t.search.sortPriceDesc}</option>
              <option value="distance">{t.search.sortDistance}</option>
              <option value="popular">{t.search.sortPopular}</option>
            </select>

            <div className="inline-flex rounded-xl border border-slate-400/15 bg-[#121A2B] p-1">
              {[
                { key: 'grid' as const, icon: Grid2x2, label: t.search.gridView },
                { key: 'list' as const, icon: List, label: t.search.listView },
                { key: 'map' as const, icon: MapIcon, label: t.search.mapView },
              ].map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setView(key)}
                  aria-label={label}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                    view === key
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 glass-card rounded-2xl p-5">
          {FilterPanel}
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="glass-card rounded-2xl overflow-hidden animate-pulse">
                  <div className="aspect-[4/3] bg-white/[0.05]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-1/2 rounded bg-white/[0.06]" />
                    <div className="h-5 w-4/5 rounded bg-white/[0.08]" />
                    <div className="h-3 w-2/3 rounded bg-white/[0.05]" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center space-y-4">
              <Search className="h-10 w-10 text-[#64748B] mx-auto" />
              <h3 className="font-display text-xl font-semibold text-white">{t.search.emptyTitle}</h3>
              <p className="text-sm text-[#94A3B8]">{t.search.emptyDesc}</p>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-primary-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              >
                {t.labels.reset}
              </button>
            </div>
          ) : view === 'map' ? (
            <InteractiveMap listings={items} />
          ) : view === 'list' ? (
            <div className="space-y-4">
              {items.map((item, idx) => (
                <ListingCard key={item.id} listing={item} layout="list" index={idx} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item, idx) => (
                <ListingCard key={item.id} listing={item} index={idx} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {view !== 'map' && totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-400/15 bg-[#121A2B] px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                {t.search.prev}
              </button>
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-400/15 bg-[#121A2B] px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                {t.search.next}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[75] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-[#04060C]/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-[#121A2B] border-t border-slate-400/15 p-6"
            >
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="text-[#94A3B8] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {FilterPanel}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn-primary-gradient mt-6 w-full rounded-xl py-3 text-sm font-semibold text-white"
              >
                {t.labels.apply}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
