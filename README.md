# Mapinim

Turn customer reviews into a beautiful one-page website for restaurants, bars, pubs, and cafés.

## What's in the MVP

- Magic-link sign-in (Supabase)
- A 4-step wizard: business details → reviews → AI analysis → site generation
- Google Maps search to import a business + its recent public reviews
- Manual review paste as a fallback
- Claude-powered review analysis with structured JSON (themes, personas, vibe, risk flags)
- Claude-powered site copy generation, grounded in the analysis
- Live preview, a section editor, publish/unpublish to `/s/<slug>`
- Dashboard listing the user's businesses and sites

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS v4
- Supabase: Postgres + Auth (magic link) + RLS
- Anthropic Claude (SDK) for analysis and generation
- Google Places API (New) for business lookup

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Supabase project

1. Create a project at https://app.supabase.com.
2. In **SQL Editor**, paste and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. In **Authentication → Providers → Email**, ensure "Enable email provider" is on.
4. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` (and add your production URL when deploying).
5. Copy the project URL and anon key from **Project Settings → API**.

### 3. Get a Google Places API key

1. In Google Cloud Console, enable **Places API (New)**.
2. Create an API key under **APIs & Services → Credentials**.
3. Recommended: restrict to your dev/prod origins.

### 4. Get an Anthropic API key

Create one at https://console.anthropic.com.

### 5. Configure environment variables

```bash
cp .env.example .env.local
# then fill in every value
```

### 6. Run

```bash
npm run dev
```

Open http://localhost:3000.

## Flow

1. `/` — landing page.
2. `/login` — magic link.
3. `/create` — business details, optionally via Google Maps search.
4. `/create/reviews?business=<id>` — paste reviews.
5. `/create/analyze?business=<id>` — runs Claude analysis, persists `analyses.payload`.
6. `/create/generate?business=<id>` — generates `SiteContent` JSON, stored on `sites`.
7. `/site/<slug>/preview` — private preview with publish bar.
8. `/site/<slug>/edit` — inline section editor.
9. `/s/<slug>` — public page (only when status = `published`).
10. `/dashboard` — your sites.

## Architecture notes

- **Grounding**: every AI claim must be backed by a review excerpt or business profile field. The analysis prompt forbids invention; the generation prompt respects `risk_flags`. Both prompts are validated with Zod, with one retry on failure.
- **Modularity**: `lib/places/index.ts` re-exports the active provider. Swap in Google Business Profile (OAuth) later without touching call sites.
- **RLS**: every user-owned table is row-locked to `auth.uid()`. Published sites + their backing businesses get a separate public-read policy so `/s/<slug>` works for anonymous visitors.
- **Attribution**: when Google data is shown, the public site footer includes "Place data powered by Google."

## What's next (post-MVP)

- Google Business Profile OAuth for the full review feed.
- Custom domains.
- Stripe billing.
- Per-section AI rewrite ("make this warmer", "shorter", etc.).
- Image generation for hero backgrounds.
