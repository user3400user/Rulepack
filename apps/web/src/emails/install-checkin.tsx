import { EmailShell } from './_layout.js';
import {
  Heading,
  Paragraph,
  PrimaryButton,
  InfoCard,
  InlineLink,
} from './_components.js';

interface InstallCheckinProps {
  kitName: string;
  kitSlug: string;
  buyerName?: string;
}

export function InstallCheckinEmail({ kitName, kitSlug, buyerName }: InstallCheckinProps) {
  return (
    <EmailShell preview={`Did the ${kitName} install work?`}>
      <Heading>Did the install work?</Heading>

      <Paragraph>
        {buyerName ? `Hi ${buyerName} — ` : ''}Two days in. How&apos;s it going with {kitName}?
      </Paragraph>

      <InfoCard>
        <strong>If something broke</strong> — hit reply, tell us what happened. We read every
        response within one working day and usually ship a fix the same week.
      </InfoCard>

      <Paragraph>
        <strong>If it worked:</strong> run the free review next. The kit fixes the baseline; the
        review shows what else is going on in your setup.
      </Paragraph>

      <div style={{ marginTop: 20 }}>
        <PrimaryButton
          href={`https://rulepack.io/review?utm_source=email&utm_campaign=install_checkin&kit=${kitSlug}`}
        >
          Run free review
        </PrimaryButton>
      </div>

      <Paragraph>
        If you forgot to install — no judgment.{' '}
        <InlineLink href="https://rulepack.io/dashboard/kits">
          Re-download the kit from your dashboard
        </InlineLink>
        . Install command, license key, and changelog are all there.
      </Paragraph>
    </EmailShell>
  );
}
