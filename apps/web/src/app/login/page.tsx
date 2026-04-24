import type { Metadata } from 'next';
import { MagicLinkForm } from '@/components/magic-link-form';

export const metadata: Metadata = {
  title: 'Sign in to Rulepack',
};

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md px-6 py-20">
      <a href="/" className="font-mono text-sm text-muted-foreground hover:text-foreground">
        ← back
      </a>
      <h1 className="mt-8 text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Magic-link only. Enter your email — we send you a one-time login link.
      </p>
      <div className="mt-8">
        <MagicLinkForm />
      </div>
      <p className="mt-8 text-xs text-muted-foreground">
        No account yet? The magic link creates one automatically.
      </p>
    </main>
  );
}
