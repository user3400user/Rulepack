import { EmailShell } from './_layout.js';
import {
  Heading,
  Paragraph,
  PrimaryButton,
  SubHeading,
  Muted,
  SuccessCard,
  InlineLink,
} from './_components.js';

interface ReviewUnlockEmailProps {
  reviewUrl: string;
  score?: number;
  topFindingTitle?: string;
  hasProUnlock?: boolean;
}

export function ReviewUnlockEmail({
  reviewUrl,
  score,
  topFindingTitle,
  hasProUnlock = false,
}: ReviewUnlockEmailProps) {
  return (
    <EmailShell preview="Your free review is ready — top 3 fixes unlocked">
      <Heading>Your review is ready.</Heading>

      <Paragraph>
        We ran all 50 rubric checks against your Claude Code setup.
        {score !== undefined ? (
          <>
            {' '}
            <strong>Score: {score}/100.</strong>
          </>
        ) : null}
        {' '}The top 3 fixes — with full code diffs — are behind one click.
      </Paragraph>

      {topFindingTitle ? (
        <>
          <SubHeading>Biggest issue we found</SubHeading>
          <Paragraph>&ldquo;{topFindingTitle}&rdquo;</Paragraph>
        </>
      ) : null}

      <div style={{ marginTop: 8, marginBottom: 24 }}>
        <PrimaryButton href={reviewUrl}>Open the review</PrimaryButton>
      </div>

      {hasProUnlock ? (
        <SuccessCard>
          <strong>All findings unlocked.</strong> Your 30-day Pro trial is already active —
          unlimited re-reviews, full fix diffs, solution library. Nothing to click.
        </SuccessCard>
      ) : (
        <Paragraph>
          The remaining findings are behind Pro (CHF 29/mo). You can also unlock everything for
          one setup by buying the{' '}
          <InlineLink href="https://rulepack.io/kits/security-baseline">
            Security Baseline kit
          </InlineLink>
          {' '}(CHF 49 once, 30 days of Pro included).
        </Paragraph>
      )}

      <Muted>
        The share link at the top of your review is public and safe to share — we never include
        your repo name, paths, or any identifying content in the rendered page.
      </Muted>
    </EmailShell>
  );
}
