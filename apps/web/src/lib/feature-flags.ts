/**
 * Feature flags. Read from env — no runtime service yet.
 * Phase 2: swap to LaunchDarkly / Vercel Edge Config if per-user variants are needed.
 */

const flagEnv = (name: string, fallback = false): boolean => {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  return raw === '1' || raw.toLowerCase() === 'true';
};

export const flags = {
  /** D10: meta-angle content allowed? Flip to false after 3 paying customers. */
  metaAngleEnabled: flagEnv('CONTENT_META_ENABLED', true),

  /** Pipeline-health breaker. `degraded` = no new content.extract jobs fire. */
  pipelineHealth: (process.env.CONTENT_PIPELINE_HEALTH as 'healthy' | 'degraded') ?? 'healthy',

  /** Video generator enabled (Phase 1b). */
  videoGeneratorEnabled: flagEnv('VIDEO_GENERATOR_ENABLED', false),

  /** TikTok cross-post enabled (after API access granted). */
  tiktokPublisherEnabled: flagEnv('TIKTOK_PUBLISHER_ENABLED', false),

  /** Marketplace (Phase 2). */
  marketplaceEnabled: flagEnv('MARKETPLACE_ENABLED', false),
};
