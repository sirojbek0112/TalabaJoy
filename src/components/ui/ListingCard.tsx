import { motion } from 'framer-motion';
import { ArrowUpRight, BedDouble, Heart, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { DecoratedListing } from '../../types';
import { formatUzs, pickText } from '../../lib/api';
import { SmartImage } from './SmartImage';

interface ListingCardProps {
  listing: DecoratedListing;
  layout?: 'grid' | 'list';
  index?: number;
}

export function ListingCard({ listing, layout = 'grid', index = 0 }: ListingCardProps) {
  const { lang, t, navigate, favoriteIds, toggleFavorite } = useApp();
  const favorited = favoriteIds.has(listing.id) || listing.isFavorited;
  const title = pickText(listing.title, lang);
  const cityLabel = pickText(listing.cityName, lang);

  if (layout === 'list') {
    return (
      <motion.article
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.36, delay: Math.min(index * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
        onClick={() => navigate(`/listings/${listing.id}`)}
        className="group glass-card glass-card-hover flex flex-col sm:flex-row overflow-hidden rounded-2xl cursor-pointer"
      >
        <div className="relative h-52 sm:h-auto sm:w-72 shrink-0 overflow-hidden bg-[#0E1424]">
          <SmartImage
            src={listing.images[0]}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B14]/75 via-transparent to-transparent" />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(listing.id);
            }}
            aria-label={favorited ? t.labels.saved : t.labels.save}
            className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md border transition-all duration-200 ${
              favorited
                ? 'bg-rose-500/85 border-rose-400/50 text-white scale-105'
                : 'bg-[#080B14]/60 border-white/15 text-white hover:bg-[#8B5CF6]/70'
            }`}
          >
            <Heart className={`h-4 w-4 ${favorited ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-2">
              <span className="text-[#A78BFA] font-medium">{t.types[listing.type]}</span>
              <span aria-hidden="true">·</span>
              <span>{cityLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{listing.district}</span>
              {listing.isOfficialUniversity && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#38BDF8] font-medium">{t.labels.official}</span>
                </>
              )}
              {listing.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#64748B]">{t.labels.demo}</span>
                </>
              )}
            </div>

            <h3 className="font-display text-lg font-semibold text-white group-hover:text-[#C4B5FD] transition-colors line-clamp-1">
              {title}
            </h3>
            <p className="mt-2 text-sm text-[#94A3B8] line-clamp-2 leading-relaxed">
              {pickText(listing.description, lang)}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-slate-400/12 pt-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
              {listing.university && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{listing.university.shortName}</span>
                  <span className="font-mono tabular-nums">{listing.distanceKm} {t.labels.kmToUni}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="h-3.5 w-3.5 text-[#A78BFA]" />
                <span className="font-mono tabular-nums">{listing.availableBeds}</span> {t.labels.availableBeds}
              </span>
              {listing.isVerified && (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t.labels.verified}
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-lg font-semibold text-white tabular-nums">
                {formatUzs(listing.priceMonthlyUzs, lang)}
              </span>
              <span className="text-xs text-[#94A3B8]">{t.labels.perMonth}</span>
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
      onClick={() => navigate(`/listings/${listing.id}`)}
      className="group glass-card glass-card-hover flex flex-col overflow-hidden rounded-2xl cursor-pointer h-full"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E1424]">
        <SmartImage
          src={listing.images[0]}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B14]/80 via-[#080B14]/15 to-transparent" />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(listing.id);
          }}
          aria-label={favorited ? t.labels.saved : t.labels.save}
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md border transition-all duration-200 focus-ring ${
            favorited
              ? 'bg-rose-500/85 border-rose-400/50 text-white scale-105'
              : 'bg-[#080B14]/55 border-white/15 text-white hover:bg-[#8B5CF6]/75'
          }`}
        >
          <Heart className={`h-4 w-4 ${favorited ? 'fill-current' : ''}`} />
        </button>

        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
          <div className="font-mono text-base font-semibold text-white tabular-nums drop-shadow">
            {formatUzs(listing.priceMonthlyUzs, lang)}
            <span className="ml-1 font-sans text-xs font-normal text-slate-300">{t.labels.perMonth}</span>
          </div>
          {listing.isVerified && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t.labels.verified}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8] mb-2 truncate">
          <span className="text-[#A78BFA] font-medium shrink-0">{t.types[listing.type]}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{cityLabel}, {listing.district}</span>
          {listing.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#64748B] shrink-0">{t.labels.demo}</span>
            </>
          )}
        </div>

        <h3 className="font-display text-base font-semibold text-white leading-snug group-hover:text-[#C4B5FD] transition-colors line-clamp-2 mb-3">
          {title}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-400/12 pt-3.5 text-xs text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
            <span className="truncate">
              {listing.university?.shortName || cityLabel} ·{' '}
              <span className="font-mono tabular-nums">{listing.distanceKm} {t.labels.kmToUni}</span>
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#CBD5E1] shrink-0 font-medium group-hover:text-white transition-colors">
            <span className="font-mono tabular-nums">{listing.availableBeds}</span> {t.labels.beds}
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </motion.article>
  );
}
