import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'How Rulepack refunds work.',
};

export default function RefundsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-2 text-3xl font-semibold">Refund Policy</h1>
      <p className="mb-8 text-sm text-muted-foreground">Last updated: 2026-04-25</p>

      <div className="prose prose-neutral max-w-none">
        <h2>Starter kits (one-time purchase)</h2>
        <p>
          30-day money-back guarantee, no questions asked. Email{' '}
          <a href="mailto:refunds@rulepack.io">refunds@rulepack.io</a> with your order ID. We&apos;ll
          process the refund through Lemon Squeezy within 3 business days.
        </p>

        <h2>Pro subscription</h2>
        <p>
          You can cancel anytime. Access continues until the end of the paid period. We do not
          refund partial months — but pause the subscription instead if you&apos;re coming back.
        </p>

        <h2>Licenses after refund</h2>
        <p>
          Refunded license keys are revoked. Files already installed via <code>npx rulepack</code>{' '}
          remain in your project — you&apos;re expected to uninstall or stop using them after refund,
          but we don&apos;t have mechanical enforcement.
        </p>
      </div>
    </main>
  );
}
