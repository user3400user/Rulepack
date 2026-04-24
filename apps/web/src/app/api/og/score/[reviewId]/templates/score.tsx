import type { ReactElement } from 'react';
import { BRAND, colorForScore, scoreLabel, type OgDimensions } from '../_shared.js';

export interface ScoreTemplateInput {
  score: number;
  topFindingTitle?: string;
  topFindingSeverity?: string;
  rubricVersion?: string;
  dims: OgDimensions;
}

export function scoreTemplate(input: ScoreTemplateInput): ReactElement {
  const { dims } = input;
  const { isStory } = dims;
  const color = colorForScore(input.score);
  const label = scoreLabel(input.score);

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
      <BrandHeader isStory={isStory} tag="Setup Review" />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: isStory ? 'center' : 'flex-start',
          gap: 16,
        }}
      >
        <div
          style={{
            fontSize: isStory ? 440 : 320,
            fontWeight: 900,
            color,
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {input.score}
          <span style={{ fontSize: isStory ? 120 : 80, color: BRAND.colors.muted }}>/100</span>
        </div>
        <div style={{ fontSize: isStory ? 40 : 32, color: BRAND.colors.muted }}>
          Claude Code Setup Score
        </div>
        <div
          style={{
            fontSize: isStory ? 36 : 28,
            color,
            fontWeight: 600,
            paddingTop: 4,
          }}
        >
          {label}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {input.topFindingTitle ? (
          <div
            style={{
              display: 'flex',
              gap: 14,
              alignItems: 'center',
              fontSize: isStory ? 30 : 24,
              color: BRAND.colors.mutedFg,
              maxWidth: isStory ? 900 : 1000,
            }}
          >
            <span
              style={{
                padding: '4px 10px',
                fontSize: isStory ? 22 : 18,
                backgroundColor: color,
                color: BRAND.colors.bg,
                textTransform: 'uppercase',
                fontWeight: 800,
                letterSpacing: 1.5,
                borderRadius: 4,
              }}
            >
              Top issue
            </span>
            <span>{input.topFindingTitle}</span>
          </div>
        ) : null}
        <Footer isStory={isStory} />
      </div>
    </div>
  );
}

function BrandHeader({ isStory, tag }: { isStory: boolean; tag: string }): ReactElement {
  return (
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
        {tag}
      </div>
    </div>
  );
}

function Footer({ isStory }: { isStory: boolean }): ReactElement {
  return (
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
        Scan yours — free
      </div>
    </div>
  );
}
