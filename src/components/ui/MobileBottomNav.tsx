import { Building2, Home, MessageSquare, Search, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function MobileBottomNav() {
  const { route, navigate, t, user, unreadMessages } = useApp();
  const pathname = route.split('?')[0];

  const items = [
    { path: '/', label: t.nav.home, icon: Home },
    { path: '/search', label: t.nav.search, icon: Search },
    { path: '/roommates', label: t.nav.roommates, icon: Users },
    { path: '/dormitories', label: t.nav.dormitories, icon: Building2 },
    { path: user ? '/messages' : '/auth', label: user ? t.nav.messages : t.nav.login, icon: MessageSquare, count: user ? unreadMessages : 0 },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-slate-400/15 bg-[#080B14]/92 backdrop-blur-xl lg:hidden px-1"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.path;
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => navigate(item.path)}
            className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium transition-colors ${
              active ? 'text-[#A78BFA]' : 'text-[#94A3B8]'
            }`}
          >
            <span className="relative">
              <Icon className="h-4 w-4" />
              {item.count ? (
                <span className="absolute -top-1 -right-2 font-mono text-[9px] font-bold text-[#38BDF8]">
                  {item.count}
                </span>
              ) : null}
            </span>
            <span className="truncate max-w-[68px]">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
