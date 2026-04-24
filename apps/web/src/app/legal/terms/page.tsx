import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms under which you may use Rulepack.',
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-2 text-3xl font-semibold">Terms of Service</h1>
      <p className="mb-8 text-sm text-muted-foreground">Last updated: 2026-04-25</p>

      <div className="prose prose-neutral max-w-none">
        <p>
          Placeholder — iubenda-generated terms will replace this page before W12 launch (W1 Block C).
        </p>

        <h2>Summary of key terms</h2>
        <ul>
          <li>
            <strong>Free review:</strong> Rate-limited to 5 reviews/day per IP. We reserve the right to
            refuse service to abusive users.
          </li>
          <li>
            <strong>Kits:</strong> Sold as-is. Commercial use allowed in your own projects. Redistribution
            forbidden without written permission.
          </li>
          <li>
            <strong>Refunds:</strong> 30-day money-back on kits. See <a href="/legal/refunds">Refund Policy</a>.
          </li>
          <li>
            <strong>Pro subscription:</strong> Cancel anytime. Access continues until the end of the
            current billing period. Kits you bought stay installed.
          </li>
          <li>
            <strong>Content use:</strong> You retain ownership of your code. If you opt in, we may use
            anonymized patterns in marketing content.
          </li>
          <li>
            <strong>Availability:</strong> Best-effort uptime. No SLA in Phase 1. Enterprise SLA available on
            request after Phase 2 (Month 6+).
          </li>
        </ul>
      </div>
    </main>
  );
}
