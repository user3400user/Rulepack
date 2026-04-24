/**
 * Shown on the review form when the user is near their daily limit.
 * The backend returns `retry_after_seconds` in 429 responses; we surface it here.
 */
interface RateLimitWarningProps {
  retryAfter: number;
}

export function RateLimitWarning({ retryAfter }: RateLimitWarningProps) {
  const hours = Math.ceil(retryAfter / 3600);

  return (
    <div className="rounded-md border border-score-critical/50 bg-score-critical/10 p-4 text-sm">
      <p className="font-semibold text-score-critical">Daily review limit reached.</p>
      <p className="mt-1 text-muted-foreground">
        Try again in ~{hours}h, or pick up the Security Baseline kit (CHF 49) — includes 30 days
        of Pro for unlimited scans.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href="/kits/security-baseline"
          className="inline-flex h-8 items-center rounded border border-border bg-background px-3 text-xs hover:bg-muted"
        >
          See the kit
        </a>
        <a
          href="/pro"
          className="inline-flex h-8 items-center rounded border border-border bg-background px-3 text-xs hover:bg-muted"
        >
          Start Pro
        </a>
      </div>
    </div>
  );
}
