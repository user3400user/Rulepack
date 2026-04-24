import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Impressum',
  description: 'Contact and legal information for Rulepack.',
};

export default function ImpressumPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-2 text-3xl font-semibold">Impressum</h1>
      <p className="mb-8 text-sm text-muted-foreground">Last updated: 2026-04-25</p>

      <div className="prose prose-neutral max-w-none">
        <h2>Responsible entity</h2>
        <p>
          Rulepack is operated as a Swiss Einzelunternehmen (sole proprietorship).
        </p>

        <p>
          <strong>Contact:</strong>
          <br />
          Email: <a href="mailto:hello@rulepack.io">hello@rulepack.io</a>
          <br />
          Privacy: <a href="mailto:privacy@rulepack.io">privacy@rulepack.io</a>
          <br />
          Legal: <a href="mailto:legal@rulepack.io">legal@rulepack.io</a>
        </p>

        <p className="text-sm text-muted-foreground">
          Full postal address and responsible person shown here once the company is registered
          (W1 Block C). Swiss law requires the responsible natural person to be identifiable for
          any commercial website — this is fulfilled via a mailing address (e.g. mailbox or
          coworking C/O). The Rulepack brand itself remains faceless in all marketing.
        </p>

        <h2>Trademarks</h2>
        <p>
          &quot;Claude&quot;, &quot;Claude Code&quot;, and related marks are trademarks of Anthropic, PBC. Rulepack
          is not affiliated with, endorsed by, or sponsored by Anthropic.
        </p>

        <h2>Liability</h2>
        <p>
          Rulepack provides automated analysis. Findings are suggestions, not guarantees. We
          accept no liability for changes you make to your own setup based on our output. Always
          review automated recommendations before applying.
        </p>
      </div>
    </main>
  );
}
