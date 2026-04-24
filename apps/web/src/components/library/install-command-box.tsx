'use client';

import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from './toast';
import { cn } from '@/lib/cn';

interface InstallCommandBoxProps {
  /** The shell command to display and copy. */
  command: string;
  /** Optional secondary line shown under the command (e.g. dry-run hint). */
  hint?: string;
  /** Label for assistive tech / visually hidden heading. Defaults to "Install command". */
  label?: string;
  /** Compact variant — smaller padding, no icon prefix. */
  compact?: boolean;
}

/**
 * Terminal-style box with a one-click copy CTA. This is the core CTA on the
 * detail page — we lean into the tactile "copy & paste" UX developers expect.
 *
 * Clipboard: uses the modern `navigator.clipboard` API. We surface both the
 * inline check-mark and a toast so the feedback is impossible to miss.
 */
export function InstallCommandBox({ command, hint, label, compact }: InstallCommandBoxProps) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(command);
      } else {
        // Fallback for non-secure contexts / older browsers.
        const ta = document.createElement('textarea');
        ta.value = command;
        ta.setAttribute('readonly', '');
        ta.style.position = 'absolute';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      showToast('Copied!', { detail: command });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed — select the text instead.', { kind: 'error' });
    }
  };

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-lg border border-border bg-muted/30',
        compact ? 'p-3' : 'p-4',
      )}
      role="region"
      aria-label={label ?? 'Install command'}
    >
      <div className="flex items-stretch gap-2">
        {!compact && (
          <span className="flex h-full items-center pr-2 pt-0.5 text-muted-foreground">
            <Terminal className="h-4 w-4" aria-hidden />
          </span>
        )}
        <pre className="flex-1 overflow-x-auto whitespace-pre font-mono text-sm leading-relaxed text-foreground">
          <span className="select-none text-muted-foreground" aria-hidden>
            ${' '}
          </span>
          {command}
        </pre>
        <button
          type="button"
          onClick={copy}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-md border px-3 font-mono text-xs transition',
            copied
              ? 'border-score-good/40 bg-score-good/10 text-score-good'
              : 'border-border bg-background text-foreground hover:border-foreground/40 hover:bg-muted',
          )}
          aria-label={copied ? 'Command copied' : 'Copy command to clipboard'}
        >
          <AnimatePresence mode="wait" initial={false}>
            {copied ? (
              <motion.span
                key="copied"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.12 }}
                className="inline-flex items-center gap-1.5"
              >
                <Check className="h-3.5 w-3.5" aria-hidden />
                Copied
              </motion.span>
            ) : (
              <motion.span
                key="copy"
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.12 }}
                className="inline-flex items-center gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden />
                Copy
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {hint && (
        <p className="mt-2 font-mono text-[11px] text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
