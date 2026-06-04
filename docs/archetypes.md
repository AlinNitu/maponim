# Business archetypes — "any business" spec

Maponim originally targeted hospitality only. To serve **any local business** while
keeping per-vertical specificity (not bland generic SaaS copy), every business
resolves to one **archetype** that drives its CTAs, section labels, and which
sections render.

Implementation: [`lib/business/taxonomy.ts`](../lib/business/taxonomy.ts).

## Resolution

A business resolves to an archetype in this order:

1. **Google Places `types`** (most reliable — e.g. `hair_care`, `gym`, `dentist`).
2. **Free-text `category`** keyword match (e.g. "Yoga & Pilates Studio" → fitness).
3. **`generic` fallback** ("Local Business") so it always resolves for anything.

```ts
resolveArchetype({ placesTypes, category }): Archetype
```

## The taxonomy

| Archetype | Primary CTA | Secondary | "Signature" section | Atmosphere |
|---|---|---|---|---|
| **Food & Drink** | Reserve a table | Get directions | Signature dishes & drinks | Show |
| **Beauty & Grooming** | Book an appointment | Call us | Signature treatments | Show |
| **Fitness & Studios** | Book a class | Get directions | Classes & programs | Show |
| **Health & Care** | Book an appointment | Call us | Services & treatments | Hide |
| **Shops & Retail** | Shop now | Visit us | Bestsellers | Optional |
| **Professional Services** | Book a consultation | Call us | Services | Hide |
| **Home & Trade** | Get a free quote | Call now | Services we offer | Hide |
| **Automotive** | Book a service | Get directions | Services | Optional |
| **Events & Venues** | Check availability | Get directions | Packages & offerings | Show |
| **Stays & Lodging** | Book a stay | Get directions | Rooms & amenities | Show |
| **Lessons & Education** | Book a lesson | Call us | Lessons & programs | Optional |
| **Local Business** *(fallback)* | Contact us | Get directions | What we offer | Optional |

All labels are localized (en/es) in the taxonomy module. "Best for" section
labels also vary per archetype (e.g. "Best for" / "We help with" / "Perfect for").

## Design decisions

1. **Labels come from this fixed table, not the AI.** The archetype decides
   section headings and CTA verbs; the AI only fills the *content*. Keeps output
   deterministic, localizable, and on-brand.
2. **Archetype controls section visibility, not just labels.** Atmosphere makes
   sense for a restaurant or hotel but not a plumber, so trades / professional /
   health hide it. Core sections (Why people love us, Signature/Services,
   Practical, Testimonials, FAQ, Final CTA) render everywhere.

## CTA kinds

The taxonomy introduces a superset of conversion kinds:
`reserve · order · book · shop · quote · contact · call · directions · menu · website · custom`.
The `SiteContent` Zod CTA enum is widened to match in Phase 2.

## Roadmap

- **Phase 0** — Marketing copy genericized. ✅
- **Phase 1** — This taxonomy + resolver. ✅
- **Phase 2** — Widen schema (`signature.kind`, CTA `kind`); backward-compatible, no DB migration (JSONB + Zod). ✅
- **Phase 3** — Archetype-aware AI prompts (analysis + generation) + cross-vertical eval. ✅ *(run `RUN_LLM_EVAL=true npm test` to exercise the LLM eval)*
- **Phase 4** — Build route: archetype-driven CTAs from available links. ✅
- **Phase 5** — Sections + i18n read archetype labels / visibility. ✅
- **Phase 6** — `/create` flow: archetype auto-detect + override. ✅ *(detected from Places type at create, stored in `businesses.social.archetype`, user-overridable via a "Business type" dropdown)*
- **Phase 7** — Cross-vertical QA + update CLAUDE.md positioning. ✅ *(eval covers 6 verticals; CLAUDE.md repositioned to "any local business")*

## Tests

Vitest is set up: `npm test` (run once) / `npm run test:watch`. The taxonomy
resolver and archetype invariants are covered in
[`lib/business/taxonomy.test.ts`](../lib/business/taxonomy.test.ts). Unit tests
are fast and call no AI. Phase 3's LLM-output eval will be a separate, opt-in
suite so the default run stays free and deterministic.
