-- Customer domains purchased through Maponim (via Vercel Domains API).
-- Each row represents a domain bought + attached to our Vercel project.
-- The same domain can never belong to two different sites — host is unique.

create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  host text not null unique,                    -- lowercased, no protocol/path (e.g. "myrestaurant.com")
  status text not null default 'provisioning'   -- 'provisioning' | 'active' | 'error'
    check (status in ('provisioning', 'active', 'error')),
  vercel_domain_id text,                        -- Vercel's internal ID for the domain
  stripe_subscription_id text,                  -- Stripe annual renewal subscription
  expires_at timestamptz,                       -- when the domain registration expires (from Vercel)
  error text,                                   -- last error message if any
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists domains_site_id_idx on public.domains(site_id);
create index if not exists domains_host_idx on public.domains(host);
create index if not exists domains_stripe_subscription_idx
  on public.domains(stripe_subscription_id);

alter table public.domains enable row level security;

-- Owners can read/manage their own site's domains.
create policy "domains_select_own"
  on public.domains for select
  using (
    exists (
      select 1 from public.sites s
      join public.businesses b on b.id = s.business_id
      where s.id = domains.site_id and b.user_id = auth.uid()
    )
  );

create policy "domains_insert_own"
  on public.domains for insert
  with check (
    exists (
      select 1 from public.sites s
      join public.businesses b on b.id = s.business_id
      where s.id = domains.site_id and b.user_id = auth.uid()
    )
  );

create policy "domains_delete_own"
  on public.domains for delete
  using (
    exists (
      select 1 from public.sites s
      join public.businesses b on b.id = s.business_id
      where s.id = domains.site_id and b.user_id = auth.uid()
    )
  );

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists domains_set_updated_at on public.domains;
create trigger domains_set_updated_at
  before update on public.domains
  for each row execute function public.set_updated_at();
