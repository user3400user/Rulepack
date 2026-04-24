interface KitMetaRowProps {
  createdAt: string | null;
  activatedAt: string | null;
  revokedAt?: string;
}

export function KitMetaRow({ createdAt, activatedAt, revokedAt }: KitMetaRowProps) {
  const items: Array<{ label: string; value: string }> = [];
  if (createdAt) items.push({ label: 'Issued', value: formatDate(createdAt) });
  if (activatedAt) items.push({ label: 'Installed', value: formatDate(activatedAt) });
  if (revokedAt) items.push({ label: 'Revoked', value: formatDate(revokedAt) });

  if (items.length === 0) return null;

  return (
    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
      {items.map(({ label, value }) => (
        <div key={label} className="flex gap-1.5">
          <dt className="font-mono uppercase tracking-wider">{label}:</dt>
          <dd className="text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(
      new Date(iso),
    );
  } catch {
    return iso.slice(0, 10);
  }
}
