import Link from 'next/link';
import { cn } from '@/lib/cn';

export type StatTone = 'good' | 'warn' | 'bad' | 'neutral';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  tone?: StatTone;
  href?: string;
}

const TONE: Record<StatTone, string> = {
  good: 'text-green-400',
  warn: 'text-amber-400',
  bad: 'text-red-400',
  neutral: 'text-foreground',
};

export function StatCard({ label, value, hint, tone = 'neutral', href }: StatCardProps) {
  const body = (
    <article
      className={cn(
        'group flex h-full flex-col justify-between rounded-lg border border-border bg-background p-5 transition',
        href ? 'cursor-pointer hover:border-foreground hover:bg-muted/30' : '',
      )}
    >
      <div>
        <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          {label}
        </h3>
        <p className={cn('mt-2 font-mono text-3xl tabular-nums', TONE[tone])}>{value}</p>
      </div>
      {hint ? (
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>{hint}</span>
          {href ? (
            <span className="opacity-0 transition group-hover:opacity-100" aria-hidden>
              →
            </span>
          ) : null}
        </div>
      ) : null}
    </article>
  );

  if (href) {
    return (
      <Link href={href} className="block" aria-label={`${label}: ${value}`}>
        {body}
      </Link>
    );
  }
  return body;
}
