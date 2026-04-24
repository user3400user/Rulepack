'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, AlertTriangle } from 'lucide-react';

type ToastKind = 'success' | 'info' | 'error';

interface ToastData {
  id: number;
  kind: ToastKind;
  message: string;
  detail?: string;
}

interface ToastContextValue {
  showToast: (message: string, opts?: { kind?: ToastKind; detail?: string }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Lightweight toast provider. Portals to <body>, auto-dismisses after 2.5s.
 * One dependency-free slot — no external libs. Uses framer-motion (already in deps).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showToast = useCallback<ToastContextValue['showToast']>((message, opts) => {
    const id = Date.now() + Math.random();
    const kind = opts?.kind ?? 'success';
    setToasts((prev) => [...prev, { id, kind, message, detail: opts?.detail }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {mounted &&
        createPortal(
          <div
            aria-live="polite"
            role="status"
            className="pointer-events-none fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2 sm:bottom-8 sm:left-auto sm:right-6 sm:translate-x-0"
          >
            <AnimatePresence initial={false}>
              {toasts.map((t) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="pointer-events-auto flex min-w-[240px] max-w-sm items-start gap-3 rounded-lg border border-border bg-background px-4 py-3 shadow-lg shadow-black/10"
                >
                  <ToastIcon kind={t.kind} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{t.message}</p>
                    {t.detail && (
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">{t.detail}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

function ToastIcon({ kind }: { kind: ToastKind }) {
  if (kind === 'success') {
    return (
      <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-score-good/15 text-score-good">
        <Check className="h-3.5 w-3.5" aria-hidden />
      </span>
    );
  }
  if (kind === 'error') {
    return (
      <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-score-critical/15 text-score-critical">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
      </span>
    );
  }
  return (
    <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-muted text-muted-foreground">
      <Info className="h-3.5 w-3.5" aria-hidden />
    </span>
  );
}

/**
 * Access the toast system. Must be used inside a <ToastProvider />.
 */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Graceful fallback — log rather than throw, so a mis-mount never
    // crashes the install flow.
    return {
      showToast: (message) => {
        if (typeof console !== 'undefined') console.info('[toast]', message);
      },
    };
  }
  return ctx;
}
