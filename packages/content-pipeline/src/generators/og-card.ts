import type {
  ContentGenerator,
  ContentSeed,
  GeneratorContext,
  GeneratorResult,
} from './types.js';
import { pickTemplate } from './types.js';

/**
 * OG-Card generator.
 *
 * The actual SVG → PNG rendering happens server-side via Satori in the /api/og/* route.
 * This generator produces the *payload* the route consumes — layout id, colors, text values.
 * We store both the payload and a stable `storage_path` pointing at the route URL (so the
 * publisher can hand it to each platform directly without re-rendering).
 */

const TEMPLATE_IDS = ['score-hero', 'finding-focus'] as const;

interface OgPayload {
  layout: (typeof TEMPLATE_IDS)[number];
  variants: {
    social: string; // URL to rendered 1200x630
    story: string; // URL to rendered 1080x1920
  };
  score: number;
  severity_color: string;
  headline: string;
  teaser: string;
}

export class OgCardGenerator implements ContentGenerator<OgPayload> {
  readonly name = 'og-card';
  readonly format = 'og_card';

  async generate(seed: ContentSeed, ctx: GeneratorContext): Promise<GeneratorResult<OgPayload>> {
    const top = seed.anonymized_findings[0];
    const template = pickTemplate(TEMPLATE_IDS, seed.seed_id);

    const headline =
      template === 'score-hero'
        ? `Score ${seed.score}/100`
        : top?.title.slice(0, 70) ?? `Score ${seed.score}/100`;

    const teaser =
      template === 'score-hero'
        ? (top?.title ?? 'Free review at rulepack.io').slice(0, 140)
        : `Score ${seed.score}/100 — fix yours free`;

    const baseUrl = `${ctx.siteUrl}/api/og/score/${seed.review_id}`;

    const payload: OgPayload = {
      layout: template,
      variants: {
        social: `${baseUrl}?format=social&tpl=${template}`,
        story: `${baseUrl}?format=story&tpl=${template}`,
      },
      score: seed.score,
      severity_color: severityColor(seed.score),
      headline,
      teaser,
    };

    return {
      payload,
      template_id: template,
      confidence_score: 0.95, // Deterministic output — high confidence by default.
      generator_cost_cents: 0, // Satori rendering is essentially free.
    };
  }
}

function severityColor(score: number): string {
  if (score < 40) return '#dc2626';
  if (score < 60) return '#ea580c';
  if (score < 80) return '#ca8a04';
  return '#16a34a';
}
