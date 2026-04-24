'use client';

import { useEffect, useState, useTransition } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';
import {
  recommend,
  QUIZ_QUESTIONS,
  archetypeShareText,
  type QuizAnswers,
  type Recommendation,
} from '@/lib/quiz-tree';

export function QuizForm() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [email, setEmail] = useState('');
  const [submitting, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);
  const reduceMotion = useReducedMotion();

  const question = QUIZ_QUESTIONS[step];
  const isComplete = step >= QUIZ_QUESTIONS.length;
  const rec: Recommendation | null = isComplete ? recommend(answers) : null;

  function pickAnswer(value: string) {
    if (!question) return;
    const updated = { ...answers, [question.id]: value };
    setAnswers(updated);
    setStep((s) => s + 1);
  }

  function goBack() {
    if (step > 0 && !isComplete) setStep((s) => s - 1);
  }

  // Keyboard shortcut: A/B/C/D/E to pick, Backspace to go back.
  useEffect(() => {
    if (isComplete) return;
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!question) return;
      if (e.key === 'Backspace' && step > 0) {
        e.preventDefault();
        goBack();
        return;
      }
      const key = e.key.toUpperCase();
      const opt = question.options.find((o) => o.hotkey === key);
      if (opt) {
        e.preventDefault();
        pickAnswer(opt.value);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [question, step, isComplete]);

  function submitEmail(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        await fetch('/api/quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers, email, archetype: rec?.archetype.id }),
        });
      } catch {
        // best-effort
      }
      setSubmitted(true);
    });
  }

  if (isComplete && rec) {
    return (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        <ArchetypeCard rec={rec} />
        <RecommendationCard rec={rec} />

        {submitted ? (
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Saved — see you at launch
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              We&apos;ll send a single email on launch day. No drip sequences.
            </p>
          </div>
        ) : (
          <form onSubmit={submitEmail} className="space-y-2" noValidate>
            <label htmlFor="email" className="text-sm font-medium">
              Want your archetype&apos;s early-access on launch day?
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="email"
                type="email"
                required
                value={email}
                disabled={submitting}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 flex-1 rounded-md border border-border bg-background px-4 font-mono text-sm outline-none transition focus:border-foreground"
                placeholder="you@dev.work"
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-11 rounded-md bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Save my spot'}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              One email at launch. No newsletter. Unsubscribe is one click.
            </p>
          </form>
        )}

        <ShareRow archetype={rec.archetype} />

        <button
          type="button"
          onClick={() => {
            setStep(0);
            setAnswers({});
            setSubmitted(false);
            setEmail('');
          }}
          className="block font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          ← Retake the quiz
        </button>
      </motion.div>
    );
  }

  if (!question) return null;

  return (
    <div className="space-y-8">
      <Progress step={step} total={QUIZ_QUESTIONS.length} />

      <AnimatePresence mode="wait">
        <motion.fieldset
          key={question.id}
          initial={reduceMotion ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
          className="space-y-6"
        >
          <div>
            <legend className="text-xl font-medium">{question.prompt}</legend>
            {question.subtext ? (
              <p className="mt-1 text-sm text-muted-foreground">{question.subtext}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            {question.options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => pickAnswer(opt.value)}
                className={cn(
                  'group flex w-full items-center gap-3 rounded-lg border border-border bg-background px-4 py-3 text-left text-sm transition',
                  'hover:border-foreground hover:bg-muted/40 focus:outline-none focus:ring-2 focus:ring-foreground/40',
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border font-mono text-xs text-muted-foreground transition group-hover:border-foreground group-hover:text-foreground">
                  {opt.hotkey}
                </span>
                <span className="flex-1">{opt.label}</span>
                <span className="font-mono text-xs text-muted-foreground opacity-0 transition group-hover:opacity-100">
                  ↵
                </span>
              </button>
            ))}
          </div>
        </motion.fieldset>
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={goBack}
          disabled={step === 0}
          className="font-mono text-xs text-muted-foreground transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
        >
          ← back
        </button>
        <p className="font-mono text-xs text-muted-foreground">
          tip: press A/B/C/D/E
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

const ACCENT_CLASSES: Record<
  import('@/lib/quiz-tree').Archetype['accent'],
  { border: string; bg: string; text: string; chipBg: string }
> = {
  orange: { border: 'border-orange-500/40', bg: 'bg-orange-500/10', text: 'text-orange-400', chipBg: 'bg-orange-500' },
  red: { border: 'border-red-500/40', bg: 'bg-red-500/10', text: 'text-red-400', chipBg: 'bg-red-500' },
  blue: { border: 'border-blue-500/40', bg: 'bg-blue-500/10', text: 'text-blue-400', chipBg: 'bg-blue-500' },
  green: { border: 'border-green-500/40', bg: 'bg-green-500/10', text: 'text-green-400', chipBg: 'bg-green-500' },
  purple: { border: 'border-purple-500/40', bg: 'bg-purple-500/10', text: 'text-purple-400', chipBg: 'bg-purple-500' },
  zinc: { border: 'border-zinc-500/40', bg: 'bg-zinc-500/10', text: 'text-zinc-400', chipBg: 'bg-zinc-500' },
};

function ArchetypeCard({ rec }: { rec: Recommendation }) {
  const a = rec.archetype;
  const c = ACCENT_CLASSES[a.accent];
  return (
    <div className={cn('rounded-xl border p-6', c.border, c.bg)}>
      <p className={cn('font-mono text-xs uppercase tracking-wider', c.text)}>
        Your archetype
      </p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight">{a.title}</h2>
      <p className={cn('mt-1 text-sm font-medium', c.text)}>{a.tagline}</p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{a.description}</p>
    </div>
  );
}

function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <div className="rounded-xl border border-foreground/80 bg-background p-6">
      <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
        What we recommend
      </p>
      <h3 className="mt-2 text-2xl font-semibold">{rec.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{rec.reason}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {rec.primary_cta && (
          <a
            href={rec.primary_cta.href}
            className="inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
          >
            {rec.primary_cta.label}
          </a>
        )}
        {rec.secondary_cta && (
          <a
            href={rec.secondary_cta.href}
            className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm transition hover:border-foreground"
          >
            {rec.secondary_cta.label}
          </a>
        )}
      </div>
    </div>
  );
}

function ShareRow({ archetype }: { archetype: import('@/lib/quiz-tree').Archetype }) {
  const [copied, setCopied] = useState(false);
  const text = archetypeShareText(archetype);
  const tweet = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://rulepack.io/quiz')}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard denied; no-op
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
      <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
        Share your archetype:
      </p>
      <a
        href={tweet}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs transition hover:border-foreground"
      >
        X / Twitter
      </a>
      <a
        href={linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs transition hover:border-foreground"
      >
        LinkedIn
      </a>
      <button
        type="button"
        onClick={copy}
        className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs transition hover:border-foreground"
      >
        {copied ? 'Copied!' : 'Copy text'}
      </button>
    </div>
  );
}

function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <motion.span
          key={i}
          aria-hidden
          initial={false}
          animate={{
            backgroundColor: i < step ? 'var(--color-foreground, #fafafa)' : 'var(--color-border, #3f3f46)',
          }}
          transition={{ duration: 0.3 }}
          className="h-1 flex-1 rounded"
        />
      ))}
      <span className="ml-2 font-mono text-xs text-muted-foreground">
        {Math.min(step + 1, total)}/{total}
      </span>
    </div>
  );
}
