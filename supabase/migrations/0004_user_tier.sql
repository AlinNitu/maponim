-- Add subscription tier to profiles. Default 'free' so new users (and existing
-- backfilled rows) start on the free tier. Stripe / Pro upgrade flow comes in a
-- later migration; this just lays the foundation for watermark gating.

alter table public.profiles
  add column if not exists tier text not null default 'free'
  check (tier in ('free', 'pro'));
