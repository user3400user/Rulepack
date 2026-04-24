import { serve } from 'inngest/next';
import { inngest } from '@/inngest/client';
import { reviewRun } from '@/inngest/functions/review-run';
import { contentExtract } from '@/inngest/functions/content-extract';
import { contentGenerate } from '@/inngest/functions/content-generate';
import { publishAsset } from '@/inngest/functions/publish';
import { publishSchedule } from '@/inngest/functions/publish-schedule';
import { metricsPull } from '@/inngest/functions/metrics-pull';
import { newsletterBuild } from '@/inngest/functions/newsletter-build';
import { cleanupFailedAssets } from '@/inngest/functions/cleanup-failed';

export const runtime = 'nodejs';
export const maxDuration = 300;

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    reviewRun,
    contentExtract,
    contentGenerate,
    publishAsset,
    publishSchedule,
    metricsPull,
    newsletterBuild,
    cleanupFailedAssets,
  ],
});
