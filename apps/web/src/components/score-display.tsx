/**
 * Legacy compatibility wrapper. The real animated score hero lives in
 * `components/result/score-hero.tsx`. This file keeps the old import path
 * working for any callers that still reference `<ScoreDisplay>` with just a score.
 */
import { ScoreHero } from '@/components/result/score-hero';

interface ScoreDisplayProps {
  score: number;
}

export function ScoreDisplay({ score }: ScoreDisplayProps) {
  return (
    <ScoreHero
      score={score}
      totalFindings={0}
      duration={null}
      shortId=""
      sourceLabel="—"
      sourceRef={null}
    />
  );
}
