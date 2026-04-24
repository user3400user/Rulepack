import { ReactNode } from 'react';
import { Button, Link, Section, Text } from '@react-email/components';
import { EMAIL_STYLES } from './_layout.js';

/**
 * Reusable composable components for email templates. Each is a thin wrapper
 * around @react-email/components primitives with consistent styling.
 */

export function Heading({ children }: { children: ReactNode }) {
  return <Text style={EMAIL_STYLES.heading}>{children}</Text>;
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <Text style={EMAIL_STYLES.subheading}>{children}</Text>;
}

export function Paragraph({ children }: { children: ReactNode }) {
  return <Text style={EMAIL_STYLES.paragraph}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={EMAIL_STYLES.muted}>{children}</Text>;
}

export function CodeBlock({ children }: { children: ReactNode }) {
  return (
    <Section style={EMAIL_STYLES.codeBlock}>
      <Text style={EMAIL_STYLES.codeText}>{children}</Text>
    </Section>
  );
}

export function PrimaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button href={href} style={EMAIL_STYLES.primaryButton}>
      {children}
    </Button>
  );
}

export function SecondaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button href={href} style={EMAIL_STYLES.secondaryButton}>
      {children}
    </Button>
  );
}

export function InfoCard({ children }: { children: ReactNode }) {
  return (
    <Section style={EMAIL_STYLES.infoCard}>
      <Text style={{ ...EMAIL_STYLES.paragraph, margin: 0 }}>{children}</Text>
    </Section>
  );
}

export function SuccessCard({ children }: { children: ReactNode }) {
  return (
    <Section style={EMAIL_STYLES.successCard}>
      <Text style={{ ...EMAIL_STYLES.paragraph, margin: 0 }}>{children}</Text>
    </Section>
  );
}

export function BulletList({ items }: { items: ReactNode[] }) {
  return (
    <ul style={EMAIL_STYLES.list}>
      {items.map((item, i) => (
        <li key={i} style={{ marginBottom: 6 }}>
          {item}
        </li>
      ))}
    </ul>
  );
}

export function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} style={EMAIL_STYLES.link}>
      {children}
    </Link>
  );
}
