interface KitStatusBadgeProps {
  active: boolean;
  revokedAt?: string;
}

export function KitStatusBadge({ active, revokedAt }: KitStatusBadgeProps) {
  if (!active) {
    return (
      <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-red-400">
        Revoked
      </span>
    );
  }
  void revokedAt;
  return (
    <span className="rounded-full border border-green-500/40 bg-green-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-green-400">
      Active
    </span>
  );
}
