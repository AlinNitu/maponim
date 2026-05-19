-- Fix infinite recursion in RLS policies on `businesses`.
--
-- 0001 added a public-read policy on `businesses`
-- (businesses_select_via_published_site) whose USING clause did
-- EXISTS (SELECT FROM sites ...). The sites policies do EXISTS back on
-- businesses — that's the cycle. Postgres aborts with
-- "infinite recursion detected in policy for relation 'businesses'".
--
-- The policy is currently dead code: /s/[slug] reads only from `sites`,
-- whose `content` JSONB has everything the renderer needs. Drop it.
-- If we ever need anon read of business rows for the public site, we'll
-- add it back behind a SECURITY DEFINER helper function so it doesn't
-- re-enter sites RLS.

drop policy if exists "businesses_select_via_published_site" on public.businesses;
