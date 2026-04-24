import { ImageResponse } from 'next/og';
import { BRAND, dimensionsFor } from './score/[reviewId]/_shared.js';

export const runtime = 'edge';

type Format = 'social' | 'story';

/**
 * Generic OG image renderer for any page. Used by blog posts, /fixes/[slug],
 * kit detail pages, and any other dynamic content that doesn't have its own
 * dedicated OG endpoint.
 *
 * Query params:
 *   ?title=...            Required. The headline (max ~120 chars).
 *   ?kicker=...           Optional. Small label above title (e.g. "Article", "Fix SEC-01").
 *   ?tag=...              Optional. Secondary tag (e.g. "Security").
 *   ?severity=critical|high|medium|low
 *   ?format=social|story  Defaults to social (1200x630).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = truncate(searchParams.get('title') ?? 'Rulepack', 140);
  const kicker = searchParams.get('kicker');
  const tag = searchParams.get('tag');
  const severity = searchParams.get('severity');
  const format = (searchParams.get('format') ?? 'social') as Format;

  const dims = dimensionsFor(format);
  const { isStory } = dims;

  const accent = severityToColor(severity);

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          backgroundColor: BRAND.colors.bg,
          color: BRAND.colors.fg,
          fontFamily: 'monospace',
          padding: isStory ? 64 : 80,
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <div style={{ fontSize: isStory ? 48 : 40, fontWeight: 700 }}>{BRAND.name}</div>
          {kicker ? (
            <div
              style={{
                fontSize: isStory ? 20 : 16,
                padding: '4px 12px',
                border: `1px solid ${BRAND.colors.border}`,
                borderRadius: 4,
                textTransform: 'uppercase',
                letterSpacing: 2,
                color: BRAND.colors.mutedFg,
              }}
            >
              {kicker}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: isStory ? 32 : 24,
          }}
        >
          {tag ? (
            <div
              style={{
                fontSize: isStory ? 28 : 22,
                color: accent,
                textTransform: 'uppercase',
                letterSpacing: 3,
                fontWeight: 600,
              }}
            >
              {tag}
            </div>
          ) : null}
          <div
            style={{
              fontSize: isStory ? 88 : 72,
              fontWeight: 800,
              lineHeight: 1.1,
              color: BRAND.colors.fg,
              letterSpacing: -1,
              maxWidth: isStory ? 900 : 1040,
            }}
          >
            {title}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 24,
            borderTop: `1px solid ${BRAND.colors.border}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                width: isStory ? 14 : 10,
                height: isStory ? 14 : 10,
                backgroundColor: accent,
                borderRadius: 999,
              }}
            />
            <div style={{ fontSize: isStory ? 32 : 24 }}>{BRAND.domain}</div>
          </div>
          <div style={{ fontSize: isStory ? 28 : 22, color: BRAND.colors.muted }}>
            Free AI review of your Claude Code setup
          </div>
        </div>
      </div>
    ),
    {
      width: dims.width,
      height: dims.height,
      headers: {
        // Generic OG renderer is driven by query params — results are stable
        // per (title, kicker, tag, severity, format) tuple, safe to cache long.
        'Cache-Control': 'public, immutable, no-transform, max-age=31536000',
      },
    },
  );
}

function severityToColor(severity: string | null): string {
  switch (severity) {
    case 'critical':
      return BRAND.colors.critical;
    case 'high':
      return BRAND.colors.high;
    case 'medium':
      return BRAND.colors.medium;
    case 'low':
      return BRAND.colors.low;
    default:
      return BRAND.colors.accent;
  }
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trimEnd()}…`;
}
