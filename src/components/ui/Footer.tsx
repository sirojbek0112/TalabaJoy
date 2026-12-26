import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Lang } from '../../types';
import { pickText } from '../../lib/api';

export function Footer() {
  const { lang, setLang, t, navigate, meta } = useApp();

  return (
    <footer className="relative z-10 mt-24 border-t border-slate-400/15 bg-[#0E1424]/85 backdrop-blur-xl pb-20 lg:pb-12">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 focus-ring rounded-lg"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8]">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.3">
                  <path d="M4 11L12 4.5L20 11" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M6.5 9.8V19.5H17.5V9.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="font-display text-2xl font-extrabold tracking-tight text-white">
                Talaba<span className="text-[#A78BFA]">Joy</span>
              </span>
            </button>
            <p className="max-w-sm text-sm leading-relaxed text-[#94A3B8]">{t.footer.desc}</p>
            <p className="text-xs text-[#64748B]">{t.footer.demoNote}</p>
            <div className="flex items-center gap-1.5 pt-1">
              {(['uz', 'ru', 'en'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    lang === code
                      ? 'bg-[#8B5CF6] text-white'
                      : 'border border-slate-400/15 bg-white/[0.03] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-4">{t.footer.navTitle}</h4>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li><button type="button" onClick={() => navigate('/search')} className="hover:text-white transition-colors">{t.nav.search}</button></li>
              <li><button type="button" onClick={() => navigate('/roommates')} className="hover:text-white transition-colors">{t.nav.roommates}</button></li>
              <li><button type="button" onClick={() => navigate('/dormitories')} className="hover:text-white transition-colors">{t.nav.dormitories}</button></li>
              <li><button type="button" onClick={() => navigate('/create-listing')} className="hover:text-white transition-colors">{t.nav.createListing}</button></li>
              <li><button type="button" onClick={() => navigate('/auth')} className="hover:text-white transition-colors">{t.nav.login}</button></li>
            </ul>
          </div>

          {/* Cities */}
          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-4">{t.footer.citiesTitle}</h4>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              {(meta?.cities || []).slice(0, 6).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/search?city=${c.slug}`)}
                    className="hover:text-white transition-colors"
                  >
                    {pickText(c.name, lang)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-4">{t.footer.helpTitle}</h4>
            <ul className="space-y-3 text-sm text-[#94A3B8]">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#A78BFA] shrink-0" />
                <span className="font-mono text-xs tabular-nums">{meta?.settings.supportPhone || '+998 71 200 11 22'}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#38BDF8] shrink-0" />
                <span className="text-xs">{meta?.settings.supportEmail || 'hello@talabajoy.uz'}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Send className="h-4 w-4 text-[#A78BFA] shrink-0" />
                <span className="text-xs">{meta?.settings.supportTelegram || '@talabajoy_support'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <span className="text-xs">Toshkent, Amir Temur shoh ko‘chasi</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-slate-400/12 pt-8 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <span>{t.footer.rights}</span>
          <span>{t.brandTagline}</span>
        </div>
      </div>
    </footer>
  );
}
