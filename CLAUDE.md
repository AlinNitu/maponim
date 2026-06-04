# Mapinim - Claude Project Instructions

## Product Summary

Mapinim generates high-converting one-page websites for any local business — restaurants, salons, gyms, clinics, shops, trades, professional services, and more — using customer reviews as the main source of truth.

The core promise:

> Turn your Google reviews into a beautiful website that shows why customers love your business.

The site is tailored to the business type via an **archetype** system (see `docs/archetypes.md`): the same engine produces a restaurant site with "Reserve a table / Signature dishes" and a plumber site with "Get a free quote / Services we offer", with the right sections shown or hidden for each.

## Target Users

Primary users:
- Local business owners of any kind (food & drink, beauty, fitness, health, retail, home & trade services, professional services, automotive, events, lodging, education)
- Small multi-location operators
- Local marketing agencies serving small businesses

Secondary users:
- Freelance web designers
- Local SEO agencies
- Business consultants

## Core MVP Goal

Build a working MVP where a user can:

1. Enter business details manually or via Google Places lookup.
2. Paste customer reviews manually.
3. Generate a structured review analysis.
4. Generate a landing page tailored to the business type (archetype).
5. Preview the website.
6. Edit generated content.
7. Publish to a public subdomain route.

## Important Constraint

Do not depend on unauthorized Google Maps scraping.

Official data sources:
- Google Places API for public place details.
- Google Business Profile API later for owner-authorized review access.
- Manual review paste/upload as MVP fallback.

The app should be designed so data ingestion is modular.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase
- LLM provider abstraction
- Google Places API abstraction
- Vercel hosting

## Product Principles

1. Grounded generation
   - Do not invent factual claims.
   - Claims must come from reviews, business profile data, or user input.
   - If evidence is weak, use softer phrasing.

2. Vertical-specific (archetype-aware)
   - Output should feel specific to the business's type, not generic. A salon should read like a salon, a law firm like a law firm.
   - The archetype (see `docs/archetypes.md`) drives vocabulary, section labels, which sections render, and CTA verbs. Never use words from an unrelated industry (e.g. no food/dining language for a non-food business).
   - Avoid generic startup SaaS wording.

3. Conversion-focused
   - Website sections should drive the business's primary action: booking, calling, directions, ordering, quotes, shopping, or visits — chosen per archetype.

4. Editable by user
   - Every generated section should be stored as structured JSON.
   - User should be able to edit generated copy.

5. Modular architecture
   - Review ingestion, AI analysis, content generation, and rendering should be separate.

## Business archetypes

Every business resolves to one of ~12 **archetypes** (food & drink, beauty, fitness, health, retail, professional, home & trade, automotive, events, lodging, education, or a generic fallback). The archetype is the bridge between "any business" and a specific, on-brand site.

- Source of truth: `lib/business/taxonomy.ts` (definitions, localized labels, resolver). Full spec: `docs/archetypes.md`.
- Resolution: Google Places type → free-text category keywords → `generic` fallback. Detected at `/create`, stored in `businesses.social.archetype`, user-overridable.
- Drives: AI vocabulary (via the brief in `lib/ai/archetypeGuidance.ts`), section labels + visibility, and CTA verbs (`lib/business/cta.ts`).
- Tests: `npm test` (unit, no AI). Opt-in cross-vertical LLM eval: `RUN_LLM_EVAL=true npm test`.

When adding a vertical or changing labels/CTAs, update the taxonomy and keep `docs/archetypes.md` in sync.

## MVP Pages

### `/`
Landing page for Mapinim.

### `/create`
Business setup flow:
- business name
- Google Maps URL optional
- business type (archetype) — auto-detected from the Google Places type, user-overridable
- business category (free-text description)
- city/country
- phone
- address
- website/social links optional
- CTA preference

### `/create/reviews`
Review input:
- paste reviews manually
- support multiple reviews separated by new lines
- optional CSV upload later

### `/create/analyze`
Runs AI analysis and shows:
- top themes
- vibe
- customer personas
- strongest selling points
- review evidence

### `/create/generate`
Generates website content.

### `/site/[slug]/preview`
Private preview page.

### `/s/[slug]`
Public generated website.

### `/dashboard`
List generated sites.

## Generated Website Sections

Recommended one-page website sections:

1. Hero
   - headline
   - subheadline
   - primary CTA
   - secondary CTA
   - rating/social proof

2. Why People Love Us
   - 3-6 review-backed reasons

3. Signature Offerings (label varies by archetype: "Signature dishes & drinks", "Signature treatments", "Services we offer", "Bestsellers", etc.)
   - the standout offerings mentioned in reviews — dishes, drinks, products, services, treatments, classes, packages

4. Atmosphere (only for archetypes where ambiance is relevant — shown for food/beauty/fitness/lodging/events, hidden for trades/professional/health)
   - cozy, lively, premium, calm, modern, professional, family-friendly, etc.

5. Best For (label varies: "Best for", "We help with", "Perfect for", "Great for")
   - the situations, needs, or occasions the business suits (date night, bridal hair, emergency repairs, tax season, family weekends, etc.)

6. Testimonials
   - short review snippets, with attribution if allowed

7. Practical Info
   - address
   - hours
   - phone
   - map link
   - booking / order / action links (per archetype)

8. FAQ
   - generated only from known data or common safe questions

9. Final CTA

## AI Output Rules

Use structured JSON. Never rely on raw prose blobs when data needs to be saved.

Example analysis JSON:

```json
{
  "business_positioning": "...",
  "confidence": "high | medium | low",
  "top_themes": [
    {
      "theme": "Friendly staff",
      "summary": "...",
      "evidence": ["review excerpt 1", "review excerpt 2"],
      "confidence": "high"
    }
  ],
  "customer_personas": [
    {
      "name": "After-work groups",
      "why_it_fits": "...",
      "evidence": []
    }
  ],
  "atmosphere": {
    "labels": ["cozy", "casual", "lively"],
    "summary": "...",
    "evidence": []
  },
  "risk_flags": [
    {
      "issue": "slow service during peak hours",
      "severity": "low | medium | high",
      "recommendation": "avoid highlighting speed as a core promise"
    }
  ]
}