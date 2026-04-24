import type { Metadata } from 'next';
import Link from 'next/link';
import { QuizForm } from '@/components/quiz-form';
import { JsonLd } from '@/components/json-ld';
import { pageMetadata, breadcrumbSchema, faqSchema } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Find your Claude Code fit — 5-question quiz',
  description:
    '5 questions. 60 seconds. We recommend the right kit or review for your project and team size.',
  path: '/quiz',
  keywords: ['Claude Code quiz', 'developer archetype', 'Claude Code setup', 'setup recommendation'],
});

const FAQ = [
  {
    q: 'How long does the quiz take?',
    a: 'Usually 60 seconds. Five questions, keyboard-navigable (A/B/C/D/E to pick, Backspace to go back).',
  },
  {
    q: 'Do I need to enter an email?',
    a: 'No. You see your archetype and recommendation immediately. Email is optional and only used for launch-day notice — one message, nothing else.',
  },
  {
    q: 'How accurate are the recommendations?',
    a: 'The logic is deterministic and based on the pain-point you select plus your team size and experience. It is not AI — just a tree. You can always ignore the result and run the free review instead.',
  },
  {
    q: 'Can I retake it?',
    a: 'Yes, click "retake the quiz" under the recommendation. Previous answers are not stored against your identity unless you gave us an email.',
  },
];

export default function QuizPage() {
  return (
    <>
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Quiz', path: '/quiz' },
          ]),
          faqSchema(FAQ),
        ]}
      />
      <main className="mx-auto max-w-xl px-6 py-16">
        <header className="mb-10">
          <Link
            href="/"
            className="font-mono text-sm text-muted-foreground transition hover:text-foreground"
          >
            ← back
          </Link>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">Find your fit</h1>
          <p className="mt-2 text-muted-foreground">
            5 questions. 60 seconds. We&apos;ll point you at the right kit or review — with a
            short archetype card you can share if you want.
          </p>
        </header>
        <QuizForm />
        <section aria-labelledby="quiz-faq" className="mt-16 space-y-4 border-t border-border pt-10">
          <h2 id="quiz-faq" className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            FAQ
          </h2>
          <dl className="space-y-4">
            {FAQ.map(({ q, a }) => (
              <div key={q}>
                <dt className="text-sm font-medium">{q}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
