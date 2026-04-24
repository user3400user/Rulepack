interface LinkedInPayload {
  body: string;
  hashtags: string[];
}

/**
 * Publish a LinkedIn Company-Page post via the Marketing/Posts API.
 * Requires a page-admin access token + w_organization_social scope.
 *
 * Notes:
 *  - LinkedIn algorithmically penalizes company-page posts (~1.6% reach in 2026).
 *  - Rulepack runs this mostly for SEO / profile-completeness, not for direct reach.
 */
export async function publishLinkedIn(opts: {
  payload: unknown;
}): Promise<{ external_id: string; external_url: string }> {
  const { body, hashtags } = opts.payload as LinkedInPayload;
  const token = process.env.LINKEDIN_COMPANY_TOKEN;
  const organizationUrn = process.env.LINKEDIN_ORGANIZATION_URN; // e.g. "urn:li:organization:12345"

  if (!token || !organizationUrn) {
    console.info('[publish:linkedin] missing env — fake publish');
    return {
      external_id: `fake-li-${Date.now()}`,
      external_url: 'https://www.linkedin.com/company/rulepack/posts/',
    };
  }

  const fullText = hashtags?.length ? `${body}\n\n${hashtags.join(' ')}` : body;

  const response = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify({
      author: organizationUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text: fullText },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
    }),
  });

  if (!response.ok) {
    throw new Error(`linkedin-api: HTTP ${response.status}`);
  }

  const data = (await response.json()) as { id?: string };
  const id = data.id ?? `unknown-${Date.now()}`;

  return {
    external_id: id,
    external_url: `https://www.linkedin.com/feed/update/${encodeURIComponent(id)}/`,
  };
}
