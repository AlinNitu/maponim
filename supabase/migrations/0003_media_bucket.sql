-- Public bucket for site media (hero + gallery photos).
-- Uploads come from server-side code using the service-role key, which bypasses RLS.
-- The bucket is public-read so generated /s/<slug> pages can <img src> the files directly.

insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do update set public = excluded.public;
