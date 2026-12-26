import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastStack() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="fixed bottom-20 right-4 z-[80] flex flex-col gap-2.5 md:bottom-6 md:right-6 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.kind === 'success' ? CheckCircle2 : t.kind === 'error' ? AlertCircle : Info;
          const accent =
            t.kind === 'success'
              ? 'text-emerald-400 border-emerald-400/25'
              : t.kind === 'error'
              ? 'text-rose-400 border-rose-400/25'
              : 'text-[#38BDF8] border-[#38BDF8]/25';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.95 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto glass-panel flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-[#F8FAFC] shadow-2xl border ${accent}`}
            >
              <Icon className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-[#94A3B8] hover:text-white transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
