import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Rulepack handles your code, emails, and analytics data.',
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-2 text-3xl font-semibold">Privacy Policy</h1>
      <p className="mb-8 text-sm text-muted-foreground">Last updated: 2026-04-25</p>

      <div className="prose prose-neutral max-w-none">
        <p>
          This page is a human-readable summary. The legally binding policy is generated via
          iubenda — the full version will live at <code>/legal/privacy/full</code> once the
          iubenda embed is wired in (W1 Block C).
        </p>

        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Email addresses</strong> you submit to the waitlist or while purchasing a kit.
          </li>
          <li>
            <strong>Code you upload</strong> (a zip of your <code>.claude/</code> directory, or a
            public GitHub repo URL we fetch on your behalf). Stored for 7 days, then deleted.
          </li>
          <li>
            <strong>Anonymous analytics</strong> via Plausible — page views, no fingerprinting,
            no cookies.
          </li>
          <li>
            <strong>Hashed IP</strong> (SHA-256) for rate-limiting and abuse prevention. We do not
            store raw IPs.
          </li>
        </ul>

        <h2>Where your code goes</h2>
        <p>
          When we review your code, we send it to Anthropic&apos;s Claude API. Under Anthropic&apos;s
          Commercial API terms, they do not use Commercial API content to train models (zero-retention).
          We never ship your code to any other third party — TTS, captions, and publishing only ever
          see anonymized, high-level summaries.
        </p>

        <h2>Content consent</h2>
        <p>
          During review, you can opt in to let us use anonymized patterns from your findings in
          marketing content (videos, blog posts). No repo names, no identifiable code, no personal
          data. Default is OFF. You can delete any published content within 24 hours via{' '}
          <a href="mailto:content-delete@rulepack.io">content-delete@rulepack.io</a>.
        </p>

        <h2>Your rights</h2>
        <p>Under DSGVO / Swiss FADP you have the right to access, correct, and delete your data.</p>
        <ul>
          <li>Email deletion: <a href="mailto:privacy@rulepack.io">privacy@rulepack.io</a></li>
          <li>Review deletion: <a href="mailto:privacy@rulepack.io">privacy@rulepack.io</a> with your share token</li>
          <li>Content deletion: <a href="mailto:content-delete@rulepack.io">content-delete@rulepack.io</a> (24h SLA)</li>
        </ul>

        <h2>Data retention</h2>
        <ul>
          <li>Uploaded code: 7 days</li>
          <li>Review results + findings: 30 days (anonymous), until deletion (authenticated)</li>
          <li>Hashed IPs for rate-limiting: 30 days</li>
          <li>Waitlist emails: until unsubscribe</li>
        </ul>

        <h2>Contact</h2>
        <p>
          Rulepack (Einzelunternehmen, Switzerland). Contact and legal address:{' '}
          <a href="/legal/impressum">see impressum</a>.
        </p>
      </div>
    </main>
  );
}
