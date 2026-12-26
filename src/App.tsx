import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AmbientCanvas } from './components/ui/AmbientCanvas';
import { SplashIntro } from './components/ui/SplashIntro';
import { Header } from './components/ui/Header';
import { Footer } from './components/ui/Footer';
import { MobileBottomNav } from './components/ui/MobileBottomNav';
import { ToastStack } from './components/ui/ToastStack';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { RoommatesPage } from './pages/RoommatesPage';
import { DormitoriesPage } from './pages/DormitoriesPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { MessagesPage } from './pages/MessagesPage';
import { CreateListingPage } from './pages/CreateListingPage';
import { AdminPage } from './pages/AdminPage';

function RouterView() {
  const { route } = useApp();
  const pathname = route.split('?')[0];

  let view: React.ReactNode = <HomePage />;
  if (pathname === '/search') view = <SearchPage />;
  else if (pathname.startsWith('/listings/')) view = <ListingDetailPage id={pathname.replace('/listings/', '')} />;
  else if (pathname === '/roommates') view = <RoommatesPage />;
  else if (pathname === '/dormitories') view = <DormitoriesPage />;
  else if (pathname === '/auth') view = <AuthPage />;
  else if (pathname === '/dashboard') view = <DashboardPage />;
  else if (pathname === '/messages') view = <MessagesPage />;
  else if (pathname === '/create-listing') view = <CreateListingPage />;
  else if (pathname === '/admin') view = <AdminPage />;

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 min-h-[calc(100vh-4rem)]"
      >
        {view}
      </motion.main>
    </AnimatePresence>
  );
}

function LenisController() {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);
    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);
  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <div className="relative min-h-screen bg-[#080B14] text-[#F8FAFC]">
          <LenisController />
          <SplashIntro />
          <AmbientCanvas />
          <Header />
          <RouterView />
          <Footer />
          <MobileBottomNav />
          <ToastStack />
        </div>
      </AppProvider>
    </MotionConfig>
  );
}
