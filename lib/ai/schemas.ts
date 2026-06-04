import { z } from "zod";
import { ARCHETYPE_IDS } from "@/lib/business/taxonomy";

export const Confidence = z.enum(["high", "medium", "low"]);
export const Severity = z.enum(["low", "medium", "high"]);

export const ThemeSchema = z.object({
  theme: z.string().min(1),
  summary: z.string().min(1),
  evidence: z.array(z.string()).default([]),
  confidence: Confidence,
});

export const PersonaSchema = z.object({
  name: z.string().min(1),
  why_it_fits: z.string().min(1),
  evidence: z.array(z.string()).default([]),
});

export const AtmosphereSchema = z.object({
  labels: z.array(z.string()).default([]),
  summary: z.string().default(""),
  evidence: z.array(z.string()).default([]),
});

export const RiskFlagSchema = z.object({
  issue: z.string(),
  severity: Severity,
  recommendation: z.string(),
});

export const AnalysisSchema = z.object({
  business_positioning: z.string(),
  confidence: Confidence,
  top_themes: z.array(ThemeSchema).default([]),
  customer_personas: z.array(PersonaSchema).default([]),
  atmosphere: AtmosphereSchema,
  signature_experiences: z.array(z.string()).default([]),
  best_for: z.array(z.string()).default([]),
  risk_flags: z.array(RiskFlagSchema).default([]),
});

export type Analysis = z.infer<typeof AnalysisSchema>;

// ---------- Site content ----------

export const CTASchema = z.object({
  label: z.string(),
  href: z.string(), // tel:, mailto:, https://, etc.
  // Conversion action kinds. Mirrors CtaKind in lib/business/taxonomy.ts so the
  // archetype-driven CTAs validate. Adding values is backward-compatible.
  kind: z.enum([
    "reserve",
    "order",
    "book",
    "shop",
    "quote",
    "contact",
    "call",
    "directions",
    "menu",
    "website",
    "custom",
  ]),
});

export const SiteImageSchema = z.object({
  url: z.string(),
  author: z.string().optional(),
  author_uri: z.string().optional(),
  alt: z.string().optional(),
});

export const RatingSchema = z.object({
  value: z.number(),
  count: z.number().int(),
  source: z.string().optional(), // e.g. "Google"
});

// AI cinemagraph generated from the hero photo (Tier 2). Attached server-side
// after the build, asynchronously, and only for paid tiers. `poster_url` is the
// original still photo, shown until the loop plays and as the reduced-motion /
// no-JS fallback.
export const HeroVideoSchema = z.object({
  url: z.string(),
  poster_url: z.string().optional(),
});

export const HeroSchema = z.object({
  eyebrow: z.string().optional(),
  headline: z.string(),
  subheadline: z.string(),
  primary_cta: CTASchema.optional(), // attached server-side (Reserve a table)
  order_cta: CTASchema.optional(), // attached server-side (Order online), only if order link supplied
  secondary_cta: CTASchema.optional(), // attached server-side (Get directions)
  rating: RatingSchema.optional(), // attached server-side from business data
  image: SiteImageSchema.optional(), // attached server-side, not by the model
  video: HeroVideoSchema.optional(), // attached server-side after build (paid tiers)
});

export const WhyLoveItemSchema = z.object({
  title: z.string(),
  body: z.string(),
  source_excerpt: z.string().optional(),
});

export const SignatureItemSchema = z.object({
  name: z.string(),
  // Per-item label kicker. Widened beyond food terms so any vertical fits;
  // i18n.signatureKind carries the localized label for each. Backward-compatible.
  kind: z.enum([
    "dish",
    "drink",
    "product",
    "service",
    "experience",
    "feature",
    "vibe",
  ]),
  description: z.string(),
});

export const AtmosphereSectionSchema = z.object({
  labels: z.array(z.string()).default([]),
  copy: z.string(),
});

export const BestForItemSchema = z.object({
  occasion: z.string(),
  why: z.string(),
});

export const TestimonialSchema = z.object({
  text: z.string(),
  author: z.string().optional(),
  rating: z.number().optional(),
});

export const PracticalInfoSchema = z.object({
  address: z.string().optional(),
  phone: z.string().optional(),
  hours: z.string().optional(),
  map_link: z.string().optional(),
  reservation_link: z.string().optional(),
  order_link: z.string().optional(),
  place_id: z.string().optional(), // Google Place ID — attached server-side, used to embed the map
});

export const FAQItemSchema = z.object({
  question: z.string(),
  answer: z.string(),
});

export const SocialsSchema = z.object({
  facebook: z.string().optional(),
  instagram: z.string().optional(),
  tiktok: z.string().optional(),
});

export const SiteContentSchema = z.object({
  // BCP-47-style language tag for all hardcoded UI strings and AI-generated
  // copy. Optional + defaulted to "en" so legacy sites built before this
  // field existed still parse and render in English.
  language: z.enum(["en", "es"]).default("en"),
  // Color theme for the customer site (section accents + primary CTA fill).
  // Defaults to "teal" — the original accent — so legacy sites still render.
  theme: z
    .enum(["teal", "blue", "purple", "pink", "red", "orange", "amber"])
    .default("teal"),
  // Resolved business archetype — drives section labels, CTA verbs, and which
  // sections render. Attached server-side at build. Defaults to "food_drink"
  // so legacy (pre-pivot, all-hospitality) sites keep their original labels.
  archetype: z.enum(ARCHETYPE_IDS).default("food_drink"),
  brand: z.object({
    name: z.string(),
    tagline: z.string().optional(),
  }),
  hero: HeroSchema,
  why_love: z.array(WhyLoveItemSchema).default([]),
  signature: z.array(SignatureItemSchema).default([]),
  atmosphere: AtmosphereSectionSchema,
  best_for: z.array(BestForItemSchema).default([]),
  testimonials: z.array(TestimonialSchema).default([]),
  practical: PracticalInfoSchema,
  faq: z.array(FAQItemSchema).default([]),
  final_cta: z.object({
    headline: z.string(),
    body: z.string().optional(),
    cta: CTASchema,
  }),
  gallery: z.array(SiteImageSchema).default([]), // attached server-side
  socials: SocialsSchema.optional(), // attached server-side from business.social
  attribution: z.string().optional(), // e.g. "Place data powered by Google"
  attribution_photos: z.string().optional(), // attached server-side
});

export type SiteContent = z.infer<typeof SiteContentSchema>;
