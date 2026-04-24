import { EmailShell } from './_layout.js';
import {
  Heading,
  Paragraph,
  BulletList,
  PrimaryButton,
  SecondaryButton,
  Muted,
} from './_components.js';

interface ProTrialReminderProps {
  daysLeft: number;
  reviewCount?: number;
  installCount?: number;
}

export function ProTrialReminderEmail({
  daysLeft,
  reviewCount,
  installCount,
}: ProTrialReminderProps) {
  const hasActivity = (reviewCount ?? 0) > 0 || (installCount ?? 0) > 0;

  return (
    <EmailShell preview={`Your Pro trial ends in ${daysLeft} days`}>
      <Heading>
        Your Pro trial ends in {daysLeft} day{daysLeft === 1 ? '' : 's'}.
      </Heading>

      {hasActivity ? (
        <Paragraph>
          During your trial you ran <strong>{reviewCount ?? 0} reviews</strong>
          {installCount ? (
            <>
              {' '}and installed <strong>{installCount} solutions</strong>
            </>
          ) : null}
          . If that was useful, stay. If not — no worries, we don&apos;t play retention games.
        </Paragraph>
      ) : (
        <Paragraph>
          Your trial expires soon. Before it does, here&apos;s a quick tour of what you&apos;d
          keep on Pro:
        </Paragraph>
      )}

      <BulletList
        items={[
          'Unlimited re-reviews with full fix diffs (not just the top 3)',
          'Access to the solution library — 40+ kits of rules, hooks, and commands',
          'Weekly pipeline updates with new rubric checks',
          'Team-share links for review reports',
          'Priority email support (usually within a working day)',
        ]}
      />

      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <PrimaryButton href="https://rulepack.io/dashboard/billing">
          Keep Pro — CHF 29/mo
        </PrimaryButton>
        <SecondaryButton href="https://rulepack.io/dashboard/billing?action=downgrade">
          Switch to Free
        </SecondaryButton>
      </div>

      <Muted>
        Cancel anytime in one click. No dark patterns, no dunning chains. If you downgrade, your
        existing reviews and kits stay accessible — only the Pro-unlocked findings lock back up.
      </Muted>
    </EmailShell>
  );
}
