import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Lang, MetaPayload, SafeUser } from '../types';
import { getDict, type TranslationDict } from '../i18n/translations';
import { api, setStoredToken } from '../lib/api';

export interface ToastItem {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TranslationDict;
  route: string;
  navigate: (to: string) => void;
  user: SafeUser | null;
  authReady: boolean;
  meta: MetaPayload | null;
  favoriteIds: Set<string>;
  unreadMessages: number;
  unreadNotifications: number;
  toasts: ToastItem[];
  toast: (message: string, kind?: ToastItem['kind']) => void;
  dismissToast: (id: string) => void;
  refreshAuth: () => Promise<void>;
  refreshMeta: () => Promise<void>;
  loginWithToken: (token: string, nextUser: SafeUser) => Promise<void>;
  logout: () => Promise<void>;
  toggleFavorite: (listingId: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = 'talabajoy_lang';

function getCurrentPath(): string {
  const path = window.location.pathname + window.location.search;
  return path || '/';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'uz';
  });

  const [route, setRoute] = useState<string>(getCurrentPath);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [meta, setMeta] = useState<MetaPayload | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, kind: ToastItem['kind'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4000);
    },
    []
  );

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(getCurrentPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshMeta = useCallback(async () => {
    try {
      const data = await api<MetaPayload>('/api/meta');
      setMeta(data);
    } catch (err) {
      console.error('Meta load error:', err);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api<{
        user: SafeUser;
        favoriteIds: string[];
        unreadMessages: number;
        unreadNotifications: number;
      }>('/api/auth/me');
      setUser(data.user);
      setFavoriteIds(new Set(data.favoriteIds || []));
      setUnreadMessages(data.unreadMessages || 0);
      setUnreadNotifications(data.unreadNotifications || 0);
    } catch {
      setUser(null);
      setFavoriteIds(new Set());
      setUnreadMessages(0);
      setUnreadNotifications(0);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    refreshMeta();
    refreshAuth();
  }, [lang, refreshMeta, refreshAuth]);

  const loginWithToken = useCallback(
    async (token: string, nextUser: SafeUser) => {
      setStoredToken(token);
      setUser(nextUser);
      await refreshAuth();
    },
    [refreshAuth]
  );

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setFavoriteIds(new Set());
    setUnreadMessages(0);
    setUnreadNotifications(0);
    navigate('/');
    toast(
      lang === 'ru' ? 'Вы вышли из аккаунта' : lang === 'en' ? 'Signed out successfully' : 'Tizimdan chiqdingiz',
      'info'
    );
  }, [lang, navigate, toast]);

  const toggleFavorite = useCallback(
    async (listingId: string): Promise<boolean> => {
      if (!user) {
        toast(
          lang === 'ru'
            ? 'Войдите, чтобы сохранять жилье'
            : lang === 'en'
            ? 'Sign in to save listings'
            : "Saqlash uchun tizimga kiring",
          'info'
        );
        navigate('/auth');
        return false;
      }
      try {
        const res = await api<{ favorited: boolean }>(`/api/favorites/${listingId}`, {
          method: 'POST',
        });
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (res.favorited) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        toast(
          res.favorited
            ? lang === 'ru'
              ? 'Добавлено в избранное'
              : lang === 'en'
              ? 'Saved to favorites'
              : 'Saqlanganlarga qo‘shildi'
            : lang === 'ru'
            ? 'Удалено из избранного'
            : lang === 'en'
            ? 'Removed from favorites'
            : 'Saqlanganlardan olib tashlandi',
          'success'
        );
        return res.favorited;
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error', 'error');
        return false;
      }
    },
    [lang, navigate, toast, user]
  );

  // Sync page title per route
  useEffect(() => {
    const pathname = route.split('?')[0];
    const d = getDict(lang);
    const titleMap: Record<string, string> = {
      '/': `TalabaJoy — ${d.brandTagline}`,
      '/search': `${d.search.title} · TalabaJoy`,
      '/roommates': `${d.roommates.title} · TalabaJoy`,
      '/dormitories': `${d.dorms.title} · TalabaJoy`,
      '/auth': `${d.auth.loginTitle} · TalabaJoy`,
      '/dashboard': `${d.nav.dashboard} · TalabaJoy`,
      '/messages': `${d.messages.title} · TalabaJoy`,
      '/create-listing': `${d.create.title} · TalabaJoy`,
      '/admin': `${d.admin.title} · TalabaJoy`,
    };
    document.title = titleMap[pathname] || `TalabaJoy — ${d.brandTagline}`;
  }, [route, lang]);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      t: getDict(lang),
      route,
      navigate,
      user,
      authReady,
      meta,
      favoriteIds,
      unreadMessages,
      unreadNotifications,
      toasts,
      toast,
      dismissToast,
      refreshAuth,
      refreshMeta,
      loginWithToken,
      logout,
      toggleFavorite,
    }),
    [
      lang,
      setLang,
      route,
      navigate,
      user,
      authReady,
      meta,
      favoriteIds,
      unreadMessages,
      unreadNotifications,
      toasts,
      toast,
      dismissToast,
      refreshAuth,
      refreshMeta,
      loginWithToken,
      logout,
      toggleFavorite,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
