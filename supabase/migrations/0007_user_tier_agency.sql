-- Allow 'agency' as a tier value. The original 0004 migration restricted tier
-- to 'free' | 'pro' via a CHECK constraint; without this, any update to
-- tier='agency' fails silently in the webhook (Supabase .update returns an
-- error but our code didn't surface it, so it looked like nothing happened).

alter table public.profiles
  drop constraint if exists profiles_tier_check;

alter table public.profiles
  add constraint profiles_tier_check check (tier in ('free', 'pro', 'agency'));
