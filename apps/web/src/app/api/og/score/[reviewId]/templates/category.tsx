import type { ReactElement } from 'react';
import { BRAND, colorForScore, severityColor, type OgDimensions } from '../_shared.js';

export interface CategoryTemplateInput {
  score: number;
  categoryCounts: Array<{ category: string; count: number; worstSeverity: string }>;
  dims: OgDimensions;
}

const CATEGORY_LABELS: Record<string, string> = {
  security: 'Security',
  memory: 'Memory',
  rules: 'Rules',
  commands: 'Commands',
  hooks: 'Hooks',
  mcp: 'MCP',
  settings: 'Settings',
  anti_patterns: 'Anti-patterns',
};

export function categoryTemplate(input: CategoryTemplateInput): ReactElement {
  const { dims } = input;
  const { isStory } = dims;
  const scoreColor = colorForScore(input.score);
  const buckets = input.categoryCounts.filter((c) => c.count > 0).slice(0, isStory ? 8 : 6);

  return (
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
          Setup Breakdown
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: isStory ? 'column' : 'row',
          alignItems: isStory ? 'stretch' : 'flex-start',
          gap: isStory ? 40 : 64,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              fontSize: isStory ? 22 : 18,
              color: BRAND.colors.muted,
              textTransform: 'uppercase',
              letterSpacing: 2,
            }}
          >
            Score
          </div>
          <div
            style={{
              fontSize: isStory ? 240 : 180,
              fontWeight: 900,
              color: scoreColor,
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {input.score}
          </div>
          <div style={{ fontSize: isStory ? 30 : 24, color: BRAND.colors.muted }}>
            / 100
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
          <div
            style={{
              fontSize: isStory ? 30 : 22,
              color: BRAND.colors.mutedFg,
              textTransform: 'uppercase',
              letterSpacing: 2,
              paddingBottom: 8,
            }}
          >
            Findings by category
          </div>
          {buckets.map((b) => (
            <div
              key={b.category}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                fontSize: isStory ? 32 : 24,
              }}
            >
              <div
                style={{
                  width: isStory ? 14 : 10,
                  height: isStory ? 14 : 10,
                  backgroundColor: severityColor(b.worstSeverity),
                  borderRadius: 999,
                }}
              />
              <div style={{ flex: 1 }}>
                {CATEGORY_LABELS[b.category] ?? b.category}
              </div>
              <div
                style={{
                  fontVariantNumeric: 'tabular-nums',
                  color: BRAND.colors.mutedFg,
                }}
              >
                {b.count} {b.count === 1 ? 'issue' : 'issues'}
              </div>
            </div>
          ))}
          {buckets.length === 0 ? (
            <div style={{ fontSize: isStory ? 32 : 24, color: BRAND.colors.good }}>
              Clean sweep — no issues detected
            </div>
          ) : null}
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
        <div style={{ fontSize: isStory ? 32 : 24 }}>{BRAND.domain}</div>
        <div style={{ fontSize: isStory ? 28 : 20, color: BRAND.colors.muted }}>
          Run the free review
        </div>
      </div>
    </div>
  );
}
