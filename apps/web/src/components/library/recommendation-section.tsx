import type { Solution } from '@rulepack/db';
import { Sparkles } from 'lucide-react';
import { SolutionCard } from './solution-card';

export interface RecommendedSolution {
  solution: Solution;
  /** Human-readable reason displayed at the top of the card. */
  reason: string;
}

interface RecommendationSectionProps {
  items: RecommendedSolution[];
  reviewScore: number | null;
  reviewCreatedAt: string;
}

/**
 * "Recommended from your review" block. Rendered only when the user has a
 * completed review with at least one critical/high finding and the scoring
 * algorithm produces >=1 match.
 */
export function RecommendationSection({
  items,
  reviewScore,
  reviewCreatedAt,
}: RecommendationSectionProps) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="recommended-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-background">
            <Sparkles className="h-3 w-3" aria-hidden />
          </span>
          <h2 id="recommended-heading" className="text-lg font-semibold">
            From your last review
          </h2>
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          score {reviewScore ?? '—'} · {new Date(reviewCreatedAt).toLocaleDateString()}
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map(({ solution, reason }) => (
          <SolutionCard key={solution.id} solution={solution} reason={reason} />
        ))}
      </ul>
    </section>
  );
}
