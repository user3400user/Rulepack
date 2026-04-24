'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';

export function CopyInstallBlock({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked, no-op — user can select manually
    }
  }

  return (
    <div className="mt-2 flex items-stretch gap-2">
      <pre
        aria-label="Install command"
        className="flex-1 overflow-x-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed"
      >
        <code>{command}</code>
      </pre>
      <button
        type="button"
        onClick={copy}
        aria-live="polite"
        className={cn(
          'shrink-0 rounded-md border px-3 text-xs font-semibold transition',
          copied
            ? 'border-green-500/50 bg-green-500/10 text-green-400'
            : 'border-border bg-background hover:border-foreground',
        )}
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}
