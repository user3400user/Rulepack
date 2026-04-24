/**
 * A small reusable alert that appears on any page that operates on user-submitted code.
 * Reminds the user where their code goes and for how long.
 */
export function ContentSafetyCheck() {
  return (
    <aside className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
      Your code passes through Anthropic&apos;s Commercial API (zero retention — not used for
      training). We store it for 7 days so you can share the review link; after that it&apos;s
      deleted. You can delete a review instantly at{' '}
      <code className="font-mono">/r/&lt;token&gt;/delete</code>.
    </aside>
  );
}
