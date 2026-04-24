import { EmailShell } from './_layout.js';
import {
  Heading,
  Paragraph,
  CodeBlock,
  PrimaryButton,
  SubHeading,
  SuccessCard,
  Muted,
  InlineLink,
} from './_components.js';

interface OrderConfirmEmailProps {
  kitName: string;
  kitSlug: string;
  licenseKey: string;
  buyerName?: string;
}

export function OrderConfirmEmail({
  kitName,
  kitSlug,
  licenseKey,
  buyerName,
}: OrderConfirmEmailProps) {
  const installCommand = `npx rulepack-cli@latest install ${kitSlug} --license ${licenseKey}`;

  return (
    <EmailShell
      preview={`Your ${kitName} is ready — install in one line`}
      postscript="Pro trial is 30 days. We never auto-bill without a separate opt-in."
      withUnsubscribe={false}
    >
      <Heading>
        {buyerName ? `Thanks, ${buyerName}. ` : ''}Your {kitName} is ready.
      </Heading>
      <Paragraph>
        Drop this command into your project terminal and the kit will be wired into{' '}
        <code>.claude/</code> in under a minute.
      </Paragraph>

      <CodeBlock>{installCommand}</CodeBlock>

      <SubHeading>Your license key</SubHeading>
      <CodeBlock>{licenseKey}</CodeBlock>
      <Muted>
        Keep this somewhere you&apos;ll find later. You can also retrieve it any time from your
        dashboard.
      </Muted>

      <SuccessCard>
        <strong>30 days of Pro is already on.</strong> Unlimited reviews, full fix diffs, and the
        solution library. No separate step, nothing to activate.
      </SuccessCard>

      <div style={{ marginTop: 20 }}>
        <PrimaryButton href={`https://rulepack.io/welcome?kit=${kitSlug}`}>
          Open welcome guide
        </PrimaryButton>
      </div>

      <Paragraph>
        Need help? Reply to this email — we read every one. Refund available within 30 days at{' '}
        <InlineLink href="mailto:refunds@rulepack.io">refunds@rulepack.io</InlineLink>.
      </Paragraph>
    </EmailShell>
  );
}
