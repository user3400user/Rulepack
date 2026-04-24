import type { ReactElement } from 'react';
import { BRAND, severityColor, colorForScore, type OgDimensions } from '../_shared.js';

export interface FindingTemplateInput {
  score: number;
  topFindingTitle?: string;
  topFindingSeverity?: string;
  topFindingCategory?: string;
  dims: OgDimensions;
}

export function findingTemplate(input: FindingTemplateInput): ReactElement {
  const { dims } = input;
  const { isStory } = dims;
  const sev = input.topFindingSeverity ?? 'high';
  const sevColor = severityColor(sev);
  const title = input.topFindingTitle ?? 'Your setup has structural issues';
  const scoreColor = colorForScore(input.score);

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
            backgroundColor: sevColor,
            color: BRAND.colors.bg,
            borderRadius: 4,
            textTransform: 'uppercase',
            letterSpacing: 2,
            fontWeight: 800,
          }}
        >
          {sev} finding
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: isStory ? 40 : 28,
        }}
      >
        <div style={{ fontSize: isStory ? 28 : 22, color: BRAND.colors.muted }}>
          Top issue in a Claude Code setup we just reviewed
          {input.topFindingCategory ? ` · category: ${input.topFindingCategory}` : ''}
        </div>
        <div
          style={{
            fontSize: isStory ? 84 : 64,
            fontWeight: 800,
            lineHeight: 1.1,
            color: BRAND.colors.fg,
            letterSpacing: -1,
          }}
        >
          {truncate(title, isStory ? 120 : 140)}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div
          style={{
            display: 'flex',
            gap: isStory ? 40 : 32,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
            }}
          >
            <div style={{ fontSize: isStory ? 20 : 16, color: BRAND.colors.muted, letterSpacing: 1, textTransform: 'uppercase' }}>
              Setup score
            </div>
            <div
              style={{
                fontSize: isStory ? 96 : 72,
                fontWeight: 900,
                color: scoreColor,
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {input.score}/100
            </div>
          </div>
          <div style={{ flex: 1 }} />
          <div
            style={{
              fontSize: isStory ? 32 : 26,
              color: BRAND.colors.mutedFg,
              maxWidth: isStory ? 600 : 500,
              textAlign: 'right',
            }}
          >
            Run the free review — see all 50 checks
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
          <div style={{ fontSize: isStory ? 26 : 20, color: BRAND.colors.muted }}>
            Free · Anonymous · 60 seconds
          </div>
        </div>
      </div>
    </div>
  );
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trimEnd()}…`;
}
