/**
 * Static SSR visual for the hero. Mimics a terminal + findings list output,
 * signaling to developers "this is a code-audit tool" at a glance. No JS cost,
 * no motion on initial paint — LCP-safe.
 */
export function HeroVisual() {
  return (
    <div
      aria-hidden
      className="relative isolate hidden select-none lg:block"
    >
      {/* Ambient gradient behind the card */}
      <div
        className="absolute -inset-8 -z-10 rounded-[2rem] bg-gradient-to-br from-emerald-500/15 via-sky-500/10 to-fuchsia-500/10 blur-3xl"
      />

      {/* Mock terminal window */}
      <div className="overflow-hidden rounded-xl border border-border bg-muted/30 shadow-2xl shadow-black/40">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
          <span className="h-3 w-3 rounded-full bg-red-500/60" />
          <span className="h-3 w-3 rounded-full bg-yellow-500/60" />
          <span className="h-3 w-3 rounded-full bg-green-500/60" />
          <span className="ml-3 font-mono text-[11px] text-muted-foreground">
            ~/my-app · rulepack review
          </span>
        </div>

        {/* Output */}
        <div className="space-y-3 p-5 font-mono text-[13px] leading-relaxed">
          <div className="text-muted-foreground">
            <span className="text-emerald-400">$</span> npx rulepack review .
          </div>
          <div className="text-muted-foreground">
            Scanning <span className="text-foreground">.claude/</span> …
            {' '}
            <span className="text-emerald-400">50 checks</span>, 8 categories
          </div>

          <div className="mt-4 border-t border-border/60 pt-4">
            <div className="flex items-baseline gap-3">
              <span className="font-sans text-xs uppercase tracking-wider text-muted-foreground">
                Score
              </span>
              <span className="text-2xl font-semibold tabular-nums text-score-medium">
                62
              </span>
              <span className="text-xs text-muted-foreground">/ 100</span>
            </div>
          </div>

          <ul className="mt-3 space-y-2.5">
            <FindingRow
              severity="CRIT"
              toneClass="bg-score-critical/15 text-score-critical"
              id="SEC-06"
              label="dangerouslyDisableSandbox enabled in settings.json"
            />
            <FindingRow
              severity="HIGH"
              toneClass="bg-score-low/15 text-score-low"
              id="MEM-03"
              label="CLAUDE.md exceeds 600 lines — compaction risk"
            />
            <FindingRow
              severity="HIGH"
              toneClass="bg-score-low/15 text-score-low"
              id="HOK-02"
              label="PreToolUse hook missing set -euo pipefail"
            />
            <li className="pt-1 text-[11px] text-muted-foreground">
              + 7 more findings · unlock with Pro
            </li>
          </ul>
        </div>
      </div>

      {/* Floating badge */}
      <div className="pointer-events-none absolute -right-4 -top-4 rounded-full border border-border bg-background px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-lg">
        ~ 60 seconds
      </div>
    </div>
  );
}

function FindingRow({
  severity,
  toneClass,
  id,
  label,
}: {
  severity: string;
  toneClass: string;
  id: string;
  label: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`inline-flex h-5 shrink-0 items-center rounded px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${toneClass}`}
      >
        {severity}
      </span>
      <span className="font-mono text-[11px] text-muted-foreground">{id}</span>
      <span className="flex-1 font-sans text-[12px] text-foreground">{label}</span>
    </li>
  );
}
