export * from './types.js';
export { OgCardGenerator } from './og-card.js';
export { TwitterThreadGenerator } from './twitter-thread.js';
export { BlogPostGenerator } from './blog-post.js';
export { LinkedInPostGenerator } from './linkedin-post.js';
export { RedditDraftGenerator } from './reddit-draft.js';

import { OgCardGenerator } from './og-card.js';
import { TwitterThreadGenerator } from './twitter-thread.js';
import { BlogPostGenerator } from './blog-post.js';
import { LinkedInPostGenerator } from './linkedin-post.js';
import { RedditDraftGenerator } from './reddit-draft.js';
import type { ContentGenerator } from './types.js';

export const GENERATORS = {
  og_card: new OgCardGenerator(),
  twitter_thread: new TwitterThreadGenerator(),
  blog_post: new BlogPostGenerator(),
  linkedin_post: new LinkedInPostGenerator(),
  reddit_draft: new RedditDraftGenerator(),
} as const satisfies Record<string, ContentGenerator>;

export type GeneratorName = keyof typeof GENERATORS;
