import { motion } from 'framer-motion';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { DecoratedListing } from '../../types';
import { formatUzs, pickText } from '../../lib/api';
import { SmartImage } from './SmartImage';

interface InteractiveMapProps {
  listings: DecoratedListing[];
}

export function InteractiveMap({ listings }: InteractiveMapProps) {
  const { lang, meta, navigate, t } = useApp();
  const [selectedId, setSelectedId] = useState<string>(listings[0]?.id || '');
  const active = listings.find((l) => l.id === selectedId) || listings[0] || null;

  const cities = meta?.cities || [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
      <div className="relative lg:col-span-8 min-h-[420px] rounded-2xl border border-slate-400/15 bg-[#0C1220] overflow-hidden p-4">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_45%,rgba(139,92,246,0.14),transparent_60%),radial-gradient(circle_at_30%_70%,rgba(56,189,248,0.1),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-subtle-grid opacity-55" />

        <svg viewBox="0 0 100 100" className="relative z-10 h-full w-full min-h-[380px]">
          {/* Stylized silhouette outline of Uzbekistan */}
          <path
            d="M8,36 L19,24 L31,32 L46,35 L58,31 L71,36 L83,31 L95,41 L88,56 L72,54 L62,67 L49,81 L36,68 L22,60 L12,48 Z"
            fill="rgba(24,34,56,0.68)"
            stroke="rgba(148,163,184,0.28)"
            strokeWidth="0.6"
          />

          {/* City anchor labels */}
          {cities.map((c) => (
            <g key={c.id} className="pointer-events-none">
              <circle cx={c.mapX} cy={c.mapY} r="0.8" fill="rgba(148,163,184,0.45)" />
              <text
                x={c.mapX}
                y={c.mapY + 3.6}
                textAnchor="middle"
                fill="rgba(203,213,225,0.65)"
                fontSize="2.2"
                fontFamily="Manrope, sans-serif"
              >
                {pickText(c.name, lang)}
              </text>
            </g>
          ))}

          {/* Interactive listing pins */}
          {listings.map((item) => {
            const city = cities.find((c) => c.slug === item.citySlug);
            const cx = Math.min(92, Math.max(10, (city?.mapX || 65) + item.mapOffsetX * 0.45));
            const cy = Math.min(84, Math.max(18, (city?.mapY || 44) + item.mapOffsetY * 0.45));
            const isSelected = active?.id === item.id;
            return (
              <g
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className="cursor-pointer"
                role="button"
                aria-label={pickText(item.title, lang)}
              >
                {isSelected && (
                  <circle cx={cx} cy={cy} r="4.2" fill="rgba(139,92,246,0.25)" />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 2.3 : 1.7}
                  fill={item.isOfficialUniversity ? '#38BDF8' : isSelected ? '#A78BFA' : '#8B5CF6'}
                  stroke="#080B14"
                  strokeWidth="0.6"
                />
              </g>
            );
          })}
        </svg>

        <div className="absolute bottom-4 left-4 flex items-center gap-4 text-[11px] text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
            {t.types.apartment} / {t.types.shared_apartment}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
            {t.labels.official}
          </span>
        </div>
      </div>

      {/* Selected Listing Preview Panel */}
      <div className="lg:col-span-4 flex flex-col">
        {active ? (
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="glass-card flex h-full flex-col overflow-hidden rounded-2xl"
          >
            <div className="aspect-[4/3] w-full overflow-hidden">
              <SmartImage
                src={active.images[0]}
                alt={pickText(active.title, lang)}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="text-xs text-[#A78BFA] font-medium mb-1">
                {t.types[active.type]} · {pickText(active.cityName, lang)}
              </div>
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                {pickText(active.title, lang)}
              </h3>
              <p className="text-xs text-[#94A3B8] flex items-center gap-1.5 mb-3">
                <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
                {active.address} ({active.distanceKm} {t.labels.kmToUni})
              </p>
              <div className="mt-auto space-y-4 border-t border-slate-400/12 pt-4">
                <div className="font-mono text-xl font-semibold text-white tabular-nums">
                  {formatUzs(active.priceMonthlyUzs, lang)}{' '}
                  <span className="font-sans text-xs font-normal text-[#94A3B8]">{t.labels.perMonth}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/listings/${active.id}`)}
                  className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white"
                >
                  {t.labels.viewDetails}
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="glass-card flex h-full items-center justify-center rounded-2xl p-8 text-sm text-[#94A3B8]">
            {t.search.emptyTitle}
          </div>
        )}
      </div>
    </div>
  );
}
