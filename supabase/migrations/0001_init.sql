-- Mapinim initial schema
-- Tables: profiles, businesses, reviews, analyses, sites
-- All user-owned tables have RLS enabled with owner-only policies.

create extension if not exists "pgcrypto";

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_self"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row when a new auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- businesses ----------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  google_place_id text,
  category text,
  city text,
  country text,
  phone text,
  address text,
  website text,
  social jsonb not null default '{}'::jsonb,
  cta_preference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists businesses_user_id_idx on public.businesses(user_id);
create index if not exists businesses_slug_idx on public.businesses(slug);

alter table public.businesses enable row level security;

create policy "businesses_select_own"
  on public.businesses for select
  using (auth.uid() = user_id);

create policy "businesses_insert_own"
  on public.businesses for insert
  with check (auth.uid() = user_id);

create policy "businesses_update_own"
  on public.businesses for update
  using (auth.uid() = user_id);

create policy "businesses_delete_own"
  on public.businesses for delete
  using (auth.uid() = user_id);

-- ---------- reviews ----------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  source text not null check (source in ('google_places', 'gbp', 'manual')),
  external_id text,
  author text,
  rating numeric(2,1),
  text text not null,
  language text,
  posted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists reviews_business_id_idx on public.reviews(business_id);

alter table public.reviews enable row level security;

create policy "reviews_select_own"
  on public.reviews for select
  using (
    exists (
      select 1 from public.businesses b
      where b.id = reviews.business_id and b.user_id = auth.uid()
    )
  );

create policy "reviews_insert_own"
  on public.reviews for insert
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = reviews.business_id and b.user_id = auth.uid()
    )
  );

create policy "reviews_delete_own"
  on public.reviews for delete
  using (
    exists (
      select 1 from public.businesses b
      where b.id = reviews.business_id and b.user_id = auth.uid()
    )
  );

-- ---------- analyses ----------
create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  model text not null,
  version integer not null default 1,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists analyses_business_id_idx on public.analyses(business_id);

alter table public.analyses enable row level security;

create policy "analyses_select_own"
  on public.analyses for select
  using (
    exists (
      select 1 from public.businesses b
      where b.id = analyses.business_id and b.user_id = auth.uid()
    )
  );

create policy "analyses_insert_own"
  on public.analyses for insert
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = analyses.business_id and b.user_id = auth.uid()
    )
  );

-- ---------- sites ----------
create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  slug text not null unique,
  content jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sites_business_id_idx on public.sites(business_id);
create index if not exists sites_slug_status_idx on public.sites(slug, status);

alter table public.sites enable row level security;

-- Owner can manage their site.
create policy "sites_select_own"
  on public.sites for select
  using (
    exists (
      select 1 from public.businesses b
      where b.id = sites.business_id and b.user_id = auth.uid()
    )
  );

create policy "sites_insert_own"
  on public.sites for insert
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = sites.business_id and b.user_id = auth.uid()
    )
  );

create policy "sites_update_own"
  on public.sites for update
  using (
    exists (
      select 1 from public.businesses b
      where b.id = sites.business_id and b.user_id = auth.uid()
    )
  );

-- Public read for *published* sites only — powers /s/[slug].
create policy "sites_select_published_public"
  on public.sites for select
  to anon, authenticated
  using (status = 'published');

-- Public read of the business row tied to a published site, for rendering.
create policy "businesses_select_via_published_site"
  on public.businesses for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.sites s
      where s.business_id = businesses.id and s.status = 'published'
    )
  );
