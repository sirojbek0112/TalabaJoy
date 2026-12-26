import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Shield,
  User,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { Lang } from '../../types';
import { getInitials } from '../../lib/api';

const LANG_OPTIONS: { code: Lang; label: string; short: string }[] = [
  { code: 'uz', label: "O'zbekcha", short: 'UZ' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'en', label: 'English', short: 'EN' },
];

export function Header() {
  const {
    lang,
    setLang,
    t,
    route,
    navigate,
    user,
    logout,
    unreadMessages,
  } = useApp();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const pathname = route.split('?')[0];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const navLinks = [
    { path: '/search', label: t.nav.search },
    { path: '/roommates', label: t.nav.roommates },
    { path: '/dormitories', label: t.nav.dormitories },
    ...(user ? [{ path: '/messages', label: t.nav.messages, count: unreadMessages }] : []),
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    setMenuOpen(false);
    navigate(path);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'glass-nav shadow-[0_14px_38px_-22px_rgba(0,0,0,0.95)]'
            : 'bg-[#080B14]/45 backdrop-blur-md border-b border-white/[0.06]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-ring rounded-lg"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3 shadow-[0_0_24px_-6px_rgba(139,92,246,0.7)]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M4 11L12 4.5L20 11" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M6.5 9.8V19.5H17.5V9.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              Talaba<span className="text-[#A78BFA] transition-colors group-hover:text-[#38BDF8]">Joy</span>
            </span>
          </button>

          {/* Zone 2: Clean single-line nav links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            {navLinks.map((item) => {
              const active = pathname === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`group relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-ring rounded ${
                    active ? 'text-white' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {item.label}
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="font-mono text-[11px] font-semibold text-[#38BDF8] tabular-nums">
                        ({item.count})
                      </span>
                    )}
                  </span>
                  <span
                    className={`absolute bottom-0 left-0 h-[2px] w-full origin-left rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] transition-transform duration-300 ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language + Primary Action / Profile */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Language switcher */}
            <div ref={langRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-400/15 bg-white/[0.03] px-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#8B5CF6]/50 transition-colors whitespace-nowrap shrink-0 focus-ring"
                aria-label="Language"
              >
                <Globe className="h-3.5 w-3.5 text-[#A78BFA]" />
                <span>{lang.toUpperCase()}</span>
                <ChevronDown className={`h-3.5 w-3.5 text-[#94A3B8] transition-transform ${langOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-36 rounded-xl bg-[#121A2B] border border-slate-400/15 p-1 shadow-2xl"
                  >
                    {LANG_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          setLang(opt.code);
                          setLangOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                          lang === opt.code
                            ? 'bg-[#8B5CF6]/20 text-white'
                            : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="font-mono text-[10px] opacity-75">{opt.short}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {user ? (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex h-9 items-center gap-2 rounded-lg border border-slate-400/15 bg-[#121A2B] pl-1.5 pr-3 text-xs font-semibold text-white hover:border-[#8B5CF6]/50 transition-colors whitespace-nowrap shrink-0 focus-ring"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-[10px] font-bold text-white">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="hidden sm:inline max-w-[110px] truncate">{user.fullName.split(' ')[0]}</span>
                  <ChevronDown className={`h-3.5 w-3.5 text-[#94A3B8] transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-56 rounded-xl bg-[#121A2B] border border-slate-400/15 p-1.5 shadow-2xl"
                    >
                      <div className="px-3 py-2 border-b border-slate-400/10 mb-1">
                        <div className="text-sm font-semibold text-white truncate">{user.fullName}</div>
                        <div className="text-xs text-[#94A3B8] truncate">{user.email}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleNav('/dashboard')}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#F8FAFC] hover:bg-white/5 transition-colors"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#A78BFA]" />
                        {t.nav.dashboard}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNav('/messages')}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-[#F8FAFC] hover:bg-white/5 transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageSquare className="h-4 w-4 text-[#38BDF8]" />
                          {t.nav.messages}
                        </span>
                        {unreadMessages > 0 && (
                          <span className="font-mono text-xs text-[#38BDF8] tabular-nums">{unreadMessages}</span>
                        )}
                      </button>
                      {(user.role === 'landlord' || user.role === 'admin') && (
                        <button
                          type="button"
                          onClick={() => handleNav('/create-listing')}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#F8FAFC] hover:bg-white/5 transition-colors"
                        >
                          <Plus className="h-4 w-4 text-emerald-400" />
                          {t.nav.createListing}
                        </button>
                      )}
                      {user.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleNav('/admin')}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#F8FAFC] hover:bg-white/5 transition-colors"
                        >
                          <Shield className="h-4 w-4 text-amber-400" />
                          {t.nav.admin}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                        }}
                        className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-slate-400/10 px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10 transition-colors"
                      >
                        <LogOut className="h-4 w-4" />
                        {t.nav.logout}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('/auth')}
                  className="hidden sm:inline-flex h-9 items-center px-3 text-sm font-medium text-[#CBD5E1] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-ring rounded-lg"
                >
                  {t.nav.login}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/auth?mode=register')}
                  className="btn-primary-gradient inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 focus-ring"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{t.nav.register}</span>
                </button>
              </div>
            )}

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-400/15 bg-white/[0.03] text-[#F8FAFC] lg:hidden focus-ring"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[75] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-[#04060C]/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-0 top-0 bottom-0 w-72 bg-[#0E1424] border-l border-slate-400/15 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-8">
                  <span className="font-display text-lg font-extrabold text-white">
                    Talaba<span className="text-[#A78BFA]">Joy</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
                    aria-label="Close menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  {[
                    { path: '/', label: t.nav.home },
                    { path: '/search', label: t.nav.search },
                    { path: '/roommates', label: t.nav.roommates },
                    { path: '/dormitories', label: t.nav.dormitories },
                    ...(user
                      ? [
                          { path: '/messages', label: t.nav.messages },
                          { path: '/dashboard', label: t.nav.dashboard },
                        ]
                      : []),
                    ...(user?.role === 'landlord' || user?.role === 'admin'
                      ? [{ path: '/create-listing', label: t.nav.createListing }]
                      : []),
                    ...(user?.role === 'admin' ? [{ path: '/admin', label: t.nav.admin }] : []),
                  ].map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => handleNav(item.path)}
                      className={`w-full rounded-lg px-3.5 py-3 text-left text-sm font-medium transition-colors ${
                        pathname === item.path
                          ? 'bg-[#8B5CF6]/20 text-white'
                          : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="mt-6 border-t border-slate-400/15 pt-5">
                  <div className="flex gap-1.5">
                    {LANG_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLang(opt.code)}
                        className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                          lang === opt.code
                            ? 'bg-[#8B5CF6] text-white'
                            : 'bg-white/[0.04] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {opt.short}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-400/15">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="w-full rounded-lg border border-rose-400/25 bg-rose-500/10 py-2.5 text-sm font-medium text-rose-200"
                  >
                    {t.nav.logout}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNav('/auth')}
                    className="btn-primary-gradient w-full rounded-lg py-2.5 text-sm font-semibold text-white"
                  >
                    {t.nav.login} / {t.nav.register}
                  </button>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
