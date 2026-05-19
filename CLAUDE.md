# Mapinim - Claude Project Instructions

## Product Summary

Mapinim generates high-converting one-page websites for restaurants, bars, pubs, cafés, and hospitality businesses using customer reviews as the main source of truth.

The core promise:

> Turn your Google reviews into a beautiful website that shows why customers love your place.

## Target Users

Primary users:
- Restaurant owners
- Bar/pub owners
- Café owners
- Small hospitality groups
- Local marketing agencies serving restaurants/bars

Secondary users:
- Freelance web designers
- Local SEO agencies
- Hospitality consultants

## Core MVP Goal

Build a working MVP where a user can:

1. Enter business details manually or via Google Places lookup.
2. Paste customer reviews manually.
3. Generate a structured review analysis.
4. Generate a restaurant/bar landing page.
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

2. Hospitality-specific
   - Output should feel specific to restaurants/bars/cafés.
   - Avoid generic startup SaaS wording.

3. Conversion-focused
   - Website sections should drive reservations, calls, directions, online orders, or visits.

4. Editable by user
   - Every generated section should be stored as structured JSON.
   - User should be able to edit generated copy.

5. Modular architecture
   - Review ingestion, AI analysis, content generation, and rendering should be separate.

## MVP Pages

### `/`
Landing page for Mapinim.

### `/create`
Business setup flow:
- business name
- Google Maps URL optional
- business category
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

3. Signature Experiences
   - dishes/drinks/vibe/occasions mentioned in reviews

4. Atmosphere
   - cozy, lively, romantic, casual, premium, family-friendly, etc.

5. Best For
   - lunch, date night, groups, after-work drinks, families, tourists, etc.

6. Testimonials
   - short review snippets, with attribution if allowed

7. Practical Info
   - address
   - hours
   - phone
   - map link
   - reservation/order links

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