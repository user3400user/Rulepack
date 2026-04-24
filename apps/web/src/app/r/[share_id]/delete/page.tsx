import { DeleteReviewForm } from '@/components/delete-review-form';

interface PageProps {
  params: Promise<{ share_id: string }>;
}

export default async function DeleteReviewPage({ params }: PageProps) {
  const { share_id } = await params;

  return (
    <main className="mx-auto max-w-md px-6 py-20">
      <a href={`/r/${share_id}`} className="font-mono text-sm text-muted-foreground hover:text-foreground">
        ← back to review
      </a>

      <h1 className="mt-6 text-2xl font-semibold">Delete this review</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Removes the review, all findings, and any uploaded code. If we had permission to use
        anonymized patterns from your review in content — that content is also removed.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        This cannot be undone.
      </p>

      <div className="mt-8">
        <DeleteReviewForm shareId={share_id} />
      </div>
    </main>
  );
}
