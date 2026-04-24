interface XThreadPayload {
  tweets: Array<{ role: string; text: string }>;
}

/**
 * Publish an X/Twitter thread via the official API v2.
 * Requires Elevated tier ($100/mo) with Write scope on the Brand account.
 *
 * Posts tweets sequentially as a reply-chain. Returns the root tweet id + url.
 */
export async function publishXThread(opts: {
  payload: unknown;
}): Promise<{ external_id: string; external_url: string }> {
  const { tweets } = opts.payload as XThreadPayload;
  if (!tweets?.length) throw new Error('x payload empty');

  const token = process.env.X_BEARER_TOKEN;
  if (!token) {
    // Dev fallback — log and return a fake id so the pipeline completes.
    console.info('[publish:x] X_BEARER_TOKEN not set — fake publish', { count: tweets.length });
    return {
      external_id: `fake-thread-${Date.now()}`,
      external_url: 'https://x.com/rulepackhq/status/fake',
    };
  }

  let inReplyTo: string | null = null;
  let rootId = '';

  for (const tweet of tweets) {
    const body: Record<string, unknown> = { text: tweet.text };
    if (inReplyTo) body.reply = { in_reply_to_tweet_id: inReplyTo };

    const response = await fetch('https://api.x.com/2/tweets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`x-api: HTTP ${response.status} — ${errText.slice(0, 200)}`);
    }

    const data = (await response.json()) as { data?: { id?: string } };
    const id = data.data?.id;
    if (!id) throw new Error('x-api: missing tweet id in response');

    inReplyTo = id;
    if (!rootId) rootId = id;

    // Avoid rate-limit spikes
    await new Promise((r) => setTimeout(r, 800));
  }

  return {
    external_id: rootId,
    external_url: `https://x.com/rulepackhq/status/${rootId}`,
  };
}
