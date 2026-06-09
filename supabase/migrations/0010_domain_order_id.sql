-- Track the in-flight Vercel registrar order. The buy endpoint returns an
-- orderId asynchronously; the domain isn't usable until the order completes.
-- We stash the orderId here so both the webhook (immediate sync poll) and
-- the GET /api/domains endpoint (frontend-driven catch-up poll) can advance
-- the row to 'active' once Vercel confirms.

alter table public.domains
  add column if not exists vercel_order_id text;

create index if not exists domains_vercel_order_idx
  on public.domains(vercel_order_id)
  where vercel_order_id is not null;
