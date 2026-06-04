// Opt-in LLM eval — calls the real Anthropic API, so it is NOT part of the
// default `npm test`. Run it explicitly:
//
//   RUN_LLM_EVAL=true npm test
//
// It generates a site for several verticals and asserts structure, grounding,
// and that vocabulary does not leak across industries (the core Phase 3 risk).

import { describe, expect, it } from "vitest";
import { analyzeReviews } from "./analyze";
import { generateSiteContent } from "./generate";
import type { SiteContent } from "./schemas";
import type { Archetype } from "@/lib/business/taxonomy";

const RUN =
  process.env.RUN_LLM_EVAL === "true" && Boolean(process.env.ANTHROPIC_API_KEY);

interface Fixture {
  archetype: Archetype;
  business: { name: string; category: string; city: string; country: string };
  reviews: string[];
  /** Words that would indicate vocabulary leaking from another industry. */
  forbidden: RegExp;
}

const FOODY = /\b(dish|dishes|delicious|tasty|cuisine|brunch|cocktail|appetizer|entree|flavou?r)\b/i;

const FIXTURES: Fixture[] = [
  {
    archetype: "food_drink",
    business: { name: "Olive & Thyme", category: "Restaurant", city: "Austin", country: "USA" },
    reviews: [
      "Best carbonara in town, the pasta is always perfectly al dente.",
      "Lovely cozy room, great for date night. The tiramisu is unreal.",
      "Staff were warm and attentive, wine list is excellent.",
      "Got the branzino special, cooked beautifully. Will be back.",
      "Romantic spot, a little pricey but worth it for a celebration.",
    ],
    forbidden: /\b(invoice|lawsuit|plumbing|appointment slot)\b/i,
  },
  {
    archetype: "professional",
    business: { name: "Hartwell & Reyes Law", category: "Family Law Firm", city: "Denver", country: "USA" },
    reviews: [
      "Maria handled my divorce with patience and total professionalism.",
      "They explained every step clearly and fought hard for custody.",
      "Responsive, honest about costs, and genuinely cared about the outcome.",
      "Got my settlement sorted faster than I expected. Highly recommend.",
      "Calm, knowledgeable, and they never made me feel rushed.",
    ],
    forbidden: FOODY,
  },
  {
    archetype: "home_trade",
    business: { name: "RapidFlow Plumbing", category: "Plumber", city: "Leeds", country: "UK" },
    reviews: [
      "Came out same day for a burst pipe, sorted it in an hour.",
      "Fair price, no surprises on the bill, very tidy work.",
      "Fixed our boiler when two others couldn't. Proper professionals.",
      "Polite, punctual, and explained what was wrong clearly.",
      "Emergency call at 11pm and they still showed up. Lifesavers.",
    ],
    forbidden: FOODY,
  },
  {
    archetype: "beauty_grooming",
    business: { name: "Gloss & Co", category: "Hair Salon", city: "Manchester", country: "UK" },
    reviews: [
      "Best balayage I've ever had, Priya really listened to what I wanted.",
      "Relaxing space and my cut has held its shape for weeks.",
      "They fixed a colour disaster from another salon. So grateful.",
      "Lovely team, great with curly hair, never rushed.",
      "Booked for my wedding hair and trial, both were flawless.",
    ],
    forbidden: FOODY,
  },
  {
    archetype: "retail",
    business: { name: "North Loop Goods", category: "Clothing Store", city: "Portland", country: "USA" },
    reviews: [
      "Beautifully curated selection, found a jacket I couldn't get anywhere else.",
      "Staff helped me put together a whole outfit, no pressure at all.",
      "Quality is excellent and prices are fair for what you get.",
      "Love the local brands they stock, always something new.",
      "Easy returns and they remembered me on my second visit.",
    ],
    forbidden: FOODY,
  },
  {
    archetype: "fitness",
    business: { name: "Forge Strength", category: "Gym", city: "Austin", country: "USA" },
    reviews: [
      "Coaches actually correct your form, I've gotten so much stronger.",
      "Welcoming to beginners, no ego in this gym at all.",
      "The 6am classes are tough but the community keeps me coming back.",
      "Clean equipment, never too crowded, great programming.",
      "Lost 20 pounds and finally enjoy training. Worth every penny.",
    ],
    forbidden: FOODY,
  },
];

function copyText(content: SiteContent): string {
  return [
    content.hero.eyebrow,
    content.hero.headline,
    content.hero.subheadline,
    ...content.why_love.flatMap((w) => [w.title, w.body]),
    ...content.signature.map((s) => s.description),
    content.atmosphere.copy,
    ...content.best_for.flatMap((b) => [b.occasion, b.why]),
    ...content.faq.flatMap((f) => [f.question, f.answer]),
    content.final_cta.headline,
    content.final_cta.body ?? "",
  ].join("\n");
}

describe.skipIf(!RUN)("LLM generation eval (archetype-aware)", () => {
  it.each(FIXTURES)(
    "$archetype: grounded, no leakage, sections fit",
    async (fx) => {
      const analysis = await analyzeReviews({
        business: fx.business,
        reviews: fx.reviews.map((text) => ({ text })),
        archetype: fx.archetype,
      });

      const content = await generateSiteContent({
        business: fx.business,
        analysis,
        review_excerpts: fx.reviews,
        archetype: fx.archetype,
      });

      const text = copyText(content);

      // Structure: brand name preserved.
      expect(content.brand.name).toBe(fx.business.name);

      // No em dashes (AI tell that the prompt forbids).
      expect(text).not.toContain("—");

      // No cross-industry vocabulary leakage.
      expect(text).not.toMatch(fx.forbidden);

      // Atmosphere-hiding verticals should not produce ambiance labels.
      if (fx.archetype === "professional" || fx.archetype === "home_trade") {
        expect(content.atmosphere.labels.length).toBe(0);
      }
    },
    180_000,
  );
});
