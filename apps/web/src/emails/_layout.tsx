import { ReactNode } from 'react';
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';

/**
 * Shared email shell. Every transactional email in `apps/web/src/emails/` should
 * compose this layout so we have a single source of truth for branding, footer,
 * and legal-compliant unsubscribe copy.
 */

const COLORS = {
  bg: '#f5f5f4',
  card: '#ffffff',
  fg: '#18181b',
  mutedFg: '#52525b',
  subtle: '#a1a1aa',
  border: '#e4e4e7',
  accent: '#0a0a0a',
  accentFg: '#fafafa',
  link: '#2563eb',
};

export interface EmailShellProps {
  preview: string;
  children: ReactNode;
  /**
   * If set, appends a "P.S." line at the bottom of the content block.
   */
  postscript?: string;
  /**
   * If true, the footer hides the unsubscribe link (only for pure-transactional
   * emails like receipts). Default: true (show link).
   */
  withUnsubscribe?: boolean;
}

export function EmailShell({ preview, children, postscript, withUnsubscribe = true }: EmailShellProps) {
  return (
    <Html>
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={bodyStyle}>
        <Container style={outerContainerStyle}>
          <BrandHeader />
          <Container style={cardStyle}>{children}
            {postscript ? (
              <>
                <Hr style={softHrStyle} />
                <Text style={psStyle}>
                  <strong>P.S.</strong> {postscript}
                </Text>
              </>
            ) : null}
          </Container>
          <EmailFooter withUnsubscribe={withUnsubscribe} />
        </Container>
      </Body>
    </Html>
  );
}

function BrandHeader() {
  return (
    <Section style={headerStyle}>
      <Text style={logoStyle}>rulepack</Text>
      <Text style={tagStyle}>AI review of your Claude Code setup</Text>
    </Section>
  );
}

function EmailFooter({ withUnsubscribe }: { withUnsubscribe: boolean }) {
  return (
    <Section style={footerStyle}>
      <Text style={footerTextStyle}>
        Rulepack — rulepack.io · support@rulepack.io
      </Text>
      <Text style={footerFineStyle}>
        {withUnsubscribe ? (
          <>
            Don&apos;t want these?{' '}
            <Link href="https://rulepack.io/dashboard/settings#emails" style={footerLinkStyle}>
              Manage email preferences
            </Link>
            {' · '}
          </>
        ) : null}
        <Link href="https://rulepack.io/legal/privacy" style={footerLinkStyle}>
          Privacy
        </Link>{' · '}
        <Link href="https://rulepack.io/legal/impressum" style={footerLinkStyle}>
          Impressum
        </Link>
      </Text>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Style tokens — centralized so every email inherits the same visual language.
// ---------------------------------------------------------------------------

export const EMAIL_STYLES = {
  heading: {
    fontSize: 28,
    lineHeight: '34px',
    fontWeight: 700,
    color: COLORS.fg,
    margin: '0 0 16px',
    letterSpacing: '-0.01em',
  } as const,
  subheading: {
    fontSize: 18,
    lineHeight: '26px',
    fontWeight: 600,
    color: COLORS.fg,
    margin: '24px 0 8px',
  } as const,
  paragraph: {
    fontSize: 15,
    lineHeight: '24px',
    color: COLORS.fg,
    margin: '0 0 16px',
  } as const,
  muted: {
    fontSize: 13,
    lineHeight: '20px',
    color: COLORS.mutedFg,
    margin: '0 0 16px',
  } as const,
  link: {
    color: COLORS.link,
    textDecoration: 'underline',
  } as const,
  codeBlock: {
    backgroundColor: '#f4f4f5',
    border: `1px solid ${COLORS.border}`,
    borderRadius: 8,
    padding: '12px 14px',
    margin: '8px 0',
  } as const,
  codeText: {
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    fontSize: 13,
    lineHeight: '20px',
    color: '#18181b',
    margin: 0,
    wordBreak: 'break-all' as const,
  } as const,
  primaryButton: {
    backgroundColor: COLORS.accent,
    color: COLORS.accentFg,
    padding: '13px 22px',
    borderRadius: 8,
    textDecoration: 'none',
    display: 'inline-block',
    fontSize: 15,
    fontWeight: 600,
    letterSpacing: 0.1,
  } as const,
  secondaryButton: {
    backgroundColor: COLORS.card,
    color: COLORS.fg,
    padding: '12px 20px',
    border: `1px solid ${COLORS.border}`,
    borderRadius: 8,
    textDecoration: 'none',
    display: 'inline-block',
    fontSize: 14,
    fontWeight: 600,
  } as const,
  infoCard: {
    backgroundColor: '#fff7ed',
    border: '1px solid #fed7aa',
    borderLeft: '4px solid #f97316',
    borderRadius: 8,
    padding: '14px 16px',
    margin: '20px 0',
  } as const,
  successCard: {
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderLeft: '4px solid #16a34a',
    borderRadius: 8,
    padding: '14px 16px',
    margin: '20px 0',
  } as const,
  list: {
    margin: '12px 0 16px',
    paddingLeft: 20,
    color: COLORS.fg,
    fontSize: 15,
    lineHeight: '24px',
  } as const,
};

const bodyStyle = {
  fontFamily:
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  backgroundColor: COLORS.bg,
  margin: 0,
  padding: 0,
};

const outerContainerStyle = {
  maxWidth: 600,
  margin: '0 auto',
  padding: '32px 16px 48px',
};

const cardStyle = {
  backgroundColor: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 12,
  padding: '32px 28px',
};

const headerStyle = {
  padding: '0 4px 18px',
  textAlign: 'left' as const,
};

const logoStyle = {
  fontSize: 22,
  fontWeight: 700,
  color: COLORS.fg,
  letterSpacing: -0.5,
  margin: 0,
  fontFamily:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
};

const tagStyle = {
  fontSize: 12,
  color: COLORS.mutedFg,
  letterSpacing: 0.4,
  textTransform: 'uppercase' as const,
  margin: '2px 0 0',
};

const footerStyle = {
  padding: '24px 12px 0',
  textAlign: 'center' as const,
};

const footerTextStyle = {
  fontSize: 12,
  color: COLORS.mutedFg,
  margin: '0 0 4px',
};

const footerFineStyle = {
  fontSize: 11,
  color: COLORS.subtle,
  margin: 0,
};

const footerLinkStyle = {
  color: COLORS.mutedFg,
  textDecoration: 'underline',
};

const softHrStyle = {
  borderTop: `1px solid ${COLORS.border}`,
  borderBottom: 'none',
  margin: '28px 0 20px',
};

const psStyle = {
  fontSize: 13,
  lineHeight: '20px',
  color: COLORS.mutedFg,
  margin: 0,
};
