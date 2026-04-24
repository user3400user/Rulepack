'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Copy, Link2 } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import { trackEvent } from '@/lib/plausible';
import { shareCopy } from './score-utils';

interface ShareRowProps {
  shareId: string;
  score: number;
  topCategory: string | null;
  ogPath: string;
}

type Platform = 'twitter' | 'linkedin' | 'hackernews' | 'reddit' | 'bluesky';

export function ShareRow({ shareId, score, topCategory, ogPath }: ShareRowProps) {
  const reduce = useReducedMotion();
  const [resultUrl, setResultUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const text = useMemo(() => shareCopy(score, topCategory), [score, topCategory]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setResultUrl(`${window.location.origin}/r/${shareId}`);
  }, [shareId]);

  async function handleCopy() {
    if (!resultUrl) return;
    try {
      await navigator.clipboard.writeText(resultUrl);
      setCopied(true);
      trackEvent('review_share_click_copy', { props: { score, platform: 'copy' } });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // noop — some older browsers disallow
    }
  }

  const shareUrls: Record<Platform, string> = useMemo(() => {
    const enc = encodeURIComponent;
    const url = resultUrl;
    return {
      twitter: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
      hackernews: `https://news.ycombinator.com/submitlink?u=${enc(url)}&t=${enc(
        `Claude Code setup scored ${score}/100`,
      )}`,
      reddit: `https://www.reddit.com/submit?url=${enc(url)}&title=${enc(
        `Claude Code setup scored ${score}/100`,
      )}`,
      bluesky: `https://bsky.app/intent/compose?text=${enc(`${text} ${url}`)}`,
    };
  }, [resultUrl, text, score]);

  function onShareClick(platform: Platform) {
    // Map to existing typed plausible events where available; fall back to copy event name with tag
    const eventName =
      platform === 'twitter'
        ? 'review_share_click_twitter'
        : platform === 'linkedin'
        ? 'review_share_click_linkedin'
        : platform === 'reddit'
        ? 'review_share_click_reddit'
        : 'review_share_click_copy';
    trackEvent(eventName, { props: { score, platform } });
  }

  return (
    <section aria-label="Share this score" className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-mono text-sm uppercase tracking-wider text-muted-foreground">
          Share this score
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground">Preview renders live</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr,auto] sm:items-stretch">
        {/* OG preview */}
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.98 }}
          whileInView={reduce ? undefined : { opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden rounded-xl border border-border bg-background/60"
        >
          <div className="relative aspect-[1200/630]">
            <Image
              src={ogPath}
              alt={`Share card preview showing score ${score} of 100`}
              fill
              sizes="(min-width: 768px) 600px, 100vw"
              className="object-cover"
              unoptimized
              priority={false}
            />
          </div>
        </motion.div>

        {/* Share controls */}
        <div className="flex flex-col gap-2 sm:min-w-[220px]">
          <ShareLink
            label="Post to X"
            href={shareUrls.twitter}
            onClick={() => onShareClick('twitter')}
          />
          <ShareLink
            label="Post to LinkedIn"
            href={shareUrls.linkedin}
            onClick={() => onShareClick('linkedin')}
          />
          <ShareLink
            label="Submit to Hacker News"
            href={shareUrls.hackernews}
            onClick={() => onShareClick('hackernews')}
          />
          <ShareLink
            label="Post to Reddit"
            href={shareUrls.reddit}
            onClick={() => onShareClick('reddit')}
          />
          <ShareLink
            label="Post to Bluesky"
            href={shareUrls.bluesky}
            onClick={() => onShareClick('bluesky')}
          />

          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 font-mono text-xs font-semibold uppercase tracking-wider transition-colors',
              copied ? 'border-score-good/50 text-score-good' : 'hover:bg-muted',
            )}
            aria-live="polite"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden />
                Copy link
              </>
            )}
          </button>

          <AnimatePresence>
            {copied && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="rounded-md border border-score-good/30 bg-score-good/10 px-3 py-2 font-mono text-[11px] text-score-good"
              >
                Link copied — paste it anywhere.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function ShareLink({
  label,
  href,
  onClick,
}: {
  label: string;
  href: string;
  onClick: () => void;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className="inline-flex h-9 items-center justify-between gap-2 rounded-md border border-border bg-background px-3 font-mono text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:bg-muted"
    >
      <span>{label}</span>
      <Link2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
    </a>
  );
}
