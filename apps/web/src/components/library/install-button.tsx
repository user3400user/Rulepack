'use client';

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { Check, PackageCheck, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useToast } from './toast';

interface InstallButtonProps {
  solutionId: string;
  solutionTitle: string;
  /** ISO timestamp of most recent install, if any. When present, renders as installed-state. */
  installedAt?: string | null;
}

/**
 * "Mark as installed" telemetry ping. Optimistic UI: flip state immediately,
 * revert on error. We don't block the user — if the ping fails, the CLI itself
 * would have told them anyway.
 */
export function InstallButton({ solutionId, solutionTitle, installedAt }: InstallButtonProps) {
  const [installed, setInstalled] = useState<string | null>(installedAt ?? null);
  const [isPending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  const markInstalled = () => {
    setBusy(true);
    const now = new Date().toISOString();
    setInstalled(now);

    startTransition(async () => {
      try {
        const res = await fetch(`/api/v1/solutions/install`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ solution_id: solutionId }),
        });
        if (!res.ok) {
          setInstalled(installedAt ?? null);
          const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
          if (res.status === 401) {
            showToast('Sign in to track installs.', { kind: 'info' });
          } else {
            showToast('Could not record install', {
              kind: 'error',
              detail: body.message ?? body.error ?? 'Try again.',
            });
          }
          return;
        }
        showToast(`Installed — ${solutionTitle}`, { detail: 'Tracked on your dashboard.' });
      } catch {
        setInstalled(installedAt ?? null);
        showToast('Network error', { kind: 'error', detail: 'Install not recorded.' });
      } finally {
        setBusy(false);
      }
    });
  };

  const isInstalled = Boolean(installed);
  const disabled = busy || isPending;

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      disabled={disabled}
      onClick={markInstalled}
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-md border px-5 font-mono text-sm transition',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40',
        isInstalled
          ? 'border-score-good/30 bg-score-good/10 text-score-good'
          : 'border-foreground bg-foreground text-background hover:bg-foreground/90',
        disabled && 'opacity-70',
      )}
      aria-pressed={isInstalled}
      aria-label={
        isInstalled
          ? `Marked installed — click to re-confirm`
          : `Mark ${solutionTitle} as installed`
      }
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
      ) : isInstalled ? (
        <Check className="h-4 w-4" aria-hidden />
      ) : (
        <PackageCheck className="h-4 w-4" aria-hidden />
      )}
      <span>{isInstalled ? `Installed · ${friendlyDate(installed)}` : 'Mark as installed'}</span>
    </motion.button>
  );
}

function friendlyDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date();
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  if (sameDay) return 'today';
  const diffMs = today.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString();
}
