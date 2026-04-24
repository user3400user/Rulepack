import { EmailShell } from './_layout.js';
import {
  Heading,
  Paragraph,
  PrimaryButton,
  SecondaryButton,
  BulletList,
  Muted,
} from './_components.js';

interface WaitlistWelcomeProps {
  position?: number;
  earlyBirdBonus?: boolean;
}

export function WaitlistWelcomeEmail({
  position,
  earlyBirdBonus = true,
}: WaitlistWelcomeProps = {}) {
  return (
    <EmailShell preview="You're on the Rulepack waitlist">
      <Heading>You&apos;re in.</Heading>

      <Paragraph>
        Thanks for joining the Rulepack waitlist.
        {position ? ` You're #${position} in line.` : ''}
      </Paragraph>

      {earlyBirdBonus ? (
        <Paragraph>
          The first 100 waitlist subscribers get <strong>50% off Pro for 3 months</strong> when we
          launch in July 2026. No coupon needed — it&apos;ll auto-apply on your first Pro order.
        </Paragraph>
      ) : null}

      <Paragraph>
        While you wait, you can already run the free review on any Claude Code setup you have
        lying around:
      </Paragraph>

      <div style={{ display: 'flex', gap: 12, marginTop: 8, marginBottom: 20 }}>
        <PrimaryButton href="https://rulepack.io/review?utm_source=email&utm_campaign=waitlist_welcome">
          Run free review
        </PrimaryButton>
        <SecondaryButton href="https://rulepack.io/quiz?utm_source=email&utm_campaign=waitlist_welcome">
          Take the setup quiz
        </SecondaryButton>
      </div>

      <Paragraph>
        What happens next — 3 emails max before launch:
      </Paragraph>
      <BulletList
        items={[
          'Mid-June: early-access invite if you want to pay before launch',
          'Early July: launch-day notice',
          'Launch day: final offer with the subscriber discount',
        ]}
      />

      <Muted>
        That&apos;s the whole plan. No drip sequences. No &quot;just checking in&quot; nonsense.
      </Muted>
    </EmailShell>
  );
}
