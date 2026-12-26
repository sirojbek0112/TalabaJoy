import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function SplashIntro() {
  const [visible, setVisible] = useState(() => {
    try {
      return !window.sessionStorage.getItem('talabajoy_intro_seen');
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = prefersReduced ? 120 : 1050;
    const timer = window.setTimeout(() => {
      setVisible(false);
      try {
        window.sessionStorage.setItem('talabajoy_intro_seen', '1');
      } catch {
        // ignore
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#080B14]"
        >
          <div className="relative flex flex-col items-center gap-4">
            <motion.div
              initial={{ scale: 0.72, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] shadow-[0_0_50px_-10px_rgba(139,92,246,0.75)]"
            >
              <svg viewBox="0 0 32 32" className="h-9 w-9 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M5 14.5L16 5.5L27 14.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8.5 13V25.5H23.5V13" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13.5 25.5V19H18.5V25.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </motion.div>
            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.18, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-3xl font-extrabold tracking-tight text-white"
            >
              Talaba<span className="text-[#A78BFA]">Joy</span>
            </motion.div>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.28, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="h-[2px] w-28 origin-left rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
