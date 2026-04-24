-- Rulepack storage buckets · 2026-04-25 · W1
-- Creates the three buckets used across the pipeline.
-- Run after the initial schema migration.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'claude-uploads',
    'claude-uploads',
    false,
    5242880, -- 5 MiB
    array['application/zip', 'application/x-zip-compressed', 'application/gzip', 'application/x-gzip', 'application/octet-stream']
  ),
  (
    'kit-releases',
    'kit-releases',
    false,
    10485760, -- 10 MiB
    array['application/gzip', 'application/x-gzip', 'text/plain']
  ),
  (
    'content-blog',
    'content-blog',
    true, -- readable by anon via CDN
    1048576, -- 1 MiB per MDX
    array['text/markdown', 'text/markdown; charset=utf-8', 'text/plain']
  ),
  (
    'content-assets',
    'content-assets',
    true, -- readable by anon — hosts rendered videos, OG images
    52428800, -- 50 MiB (videos)
    array['video/mp4', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/json']
  )
on conflict (id) do nothing;

-- Service-role has full access automatically. For the authenticated user we
-- want them to be able to upload their own `.claude/` zip via the signed
-- URL flow from /api/upload. The service client does the write, so no extra
-- policies needed for Phase 1.

-- Public read on content-blog and content-assets (for SEO + OG cards)
create policy if not exists "Public can read blog" on storage.objects
  for select using (bucket_id = 'content-blog');

create policy if not exists "Public can read content-assets" on storage.objects
  for select using (bucket_id = 'content-assets');
