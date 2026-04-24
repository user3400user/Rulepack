'use client';

import { useState } from 'react';
import { ChevronRight, FileCode } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/cn';

export interface FilePreviewEntry {
  path: string;
  content?: string;
  checksum_sha256?: string;
}

interface FilePreviewProps {
  file: FilePreviewEntry;
}

/**
 * Expandable preview of a single solution file.
 * No shiki — we keep bundle-size tight and use a plain <pre> with font-mono.
 * Content is truncated at 400 lines; the CLI gets the full file anyway.
 */
export function FilePreview({ file }: FilePreviewProps) {
  const [open, setOpen] = useState(false);
  const hasContent = Boolean(file.content && file.content.trim().length > 0);
  const truncated = hasContent ? truncateLines(file.content!, 400) : null;

  return (
    <div className="rounded-md border border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition hover:bg-muted/40"
        aria-expanded={open}
        aria-controls={`preview-${safeId(file.path)}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <FileCode className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <code className="truncate font-mono text-xs text-foreground">{file.path}</code>
        </div>
        <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] text-muted-foreground">
          {file.checksum_sha256 && (
            <span title={file.checksum_sha256}>{file.checksum_sha256.slice(0, 8)}</span>
          )}
          <ChevronRight
            className={cn('h-4 w-4 transition-transform', open && 'rotate-90')}
            aria-hidden
          />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`preview-${safeId(file.path)}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="overflow-hidden border-t border-border"
          >
            {hasContent ? (
              <pre className="max-h-96 overflow-auto bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground/90">
                {truncated}
              </pre>
            ) : (
              <p className="p-3 font-mono text-xs text-muted-foreground">
                Binary or large file — fetched at install time.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function truncateLines(content: string, maxLines: number): string {
  const lines = content.split('\n');
  if (lines.length <= maxLines) return content;
  return `${lines.slice(0, maxLines).join('\n')}\n\n… ${lines.length - maxLines} more lines (get the full file with the CLI)`;
}

function safeId(path: string): string {
  return path.replace(/[^a-zA-Z0-9_-]/g, '-');
}
