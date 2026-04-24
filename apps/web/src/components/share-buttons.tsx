/**
 * Legacy compatibility wrapper. Use `components/result/share-row.tsx` directly
 * for the full OG-preview + multi-platform share experience on the result page.
 */
import { ShareRow } from '@/components/result/share-row';

interface ShareButtonsProps {
  shareId: string;
  score: number;
  topCategory?: string | null;
  ogPath?: string;
}

export function ShareButtons({
  shareId,
  score,
  topCategory = null,
  ogPath,
}: ShareButtonsProps) {
  return (
    <ShareRow
      shareId={shareId}
      score={score}
      topCategory={topCategory}
      ogPath={ogPath ?? `/api/og/score/${shareId}`}
    />
  );
}
