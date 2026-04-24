/**
 * Legacy compatibility wrapper. The rich diff-card lives in
 * `components/result/finding-diff-card.tsx`.
 */
import type { Finding } from '@rulepack/db';
import { FindingDiffCard } from '@/components/result/finding-diff-card';

interface FindingCardProps {
  finding: Finding;
  index?: number;
}

export function FindingCard({ finding, index = 0 }: FindingCardProps) {
  return <FindingDiffCard finding={finding} index={index} />;
}
