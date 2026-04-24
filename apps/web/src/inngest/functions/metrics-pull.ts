import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';

/**
 * Hourly cron: pull engagement metrics for every published asset from platform APIs.
 * Phase 1: YouTube Shorts only (API has a real `statistics` endpoint).
 * Phase 2: X, LinkedIn (if they expose per-tweet / per-post analytics).
 */
export const metricsPull = inngest.createFunction(
  {
    id: 'metrics-pull',
    name: 'Metrics: pull platform stats',
    retries: 1,
  },
  { cron: '0 * * * *' }, // every hour
  async () => {
    const brandId = process.env.NEXT_PUBLIC_BRAND_ID;
    if (!brandId) return { ok: false, error: 'brand_misconfigured' };

    const ytKey = process.env.YOUTUBE_API_KEY;
    if (!ytKey) {
      return { ok: true, skipped: 'no_youtube_key' };
    }

    const supabase = createServiceClient();
    const db = scoped(supabase, brandId);

    const { data: ytJobs } = await db
      .from('publishing_jobs')
      .select('id, external_id')
      .eq('platform', 'youtube_shorts')
      .eq('status', 'published')
      .not('external_id', 'is', null)
      .limit(50);

    if (!ytJobs || ytJobs.length === 0) return { ok: true, pulled: 0 };

    const videoIds = ytJobs.map((j) => j.external_id).filter(Boolean);
    const idsParam = videoIds.join(',');

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${idsParam}&key=${ytKey}`,
      { signal: AbortSignal.timeout(10_000) },
    );

    if (!response.ok) {
      return { ok: false, error: `youtube_api:${response.status}` };
    }

    const body = (await response.json()) as {
      items?: Array<{
        id: string;
        statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
      }>;
    };

    let pulled = 0;
    for (const item of body.items ?? []) {
      const job = ytJobs.find((j) => j.external_id === item.id);
      if (!job) continue;

      await db.from('metrics').insert({
        publishing_job_id: job.id,
        platform: 'youtube_shorts',
        views: Number(item.statistics?.viewCount ?? 0),
        likes: Number(item.statistics?.likeCount ?? 0),
        comments: Number(item.statistics?.commentCount ?? 0),
        raw: item.statistics ?? {},
      });
      pulled += 1;
    }

    return { ok: true, pulled };
  },
);
