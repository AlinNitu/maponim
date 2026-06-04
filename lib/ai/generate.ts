import { anthropic, ANTHROPIC_MODEL } from "@/lib/anthropic";
import { GENERATION_SYSTEM } from "./prompts";
import { buildArchetypeBrief } from "./archetypeGuidance";
import {
  SiteContentSchema,
  type Analysis,
  type SiteContent,
} from "./schemas";
import { extractJson } from "./json";
import { LANGUAGE_AI_NAMES, type Language } from "@/lib/i18n";
import { DEFAULT_ARCHETYPE, type Archetype } from "@/lib/business/taxonomy";

export interface GenerateInput {
  business: {
    name: string;
    category?: string;
    city?: string;
    country?: string;
    phone?: string;
    address?: string;
    website?: string;
    google_maps_uri?: string;
    reservation_link?: string;
    order_link?: string;
    cta_preference?: string;
    rating?: number;
    user_rating_count?: number;
  };
  analysis: Analysis;
  review_excerpts: string[]; // verbatim snippets the model may quote for testimonials
  /** Resolved business archetype, steers voice + vocabulary + sections. */
  archetype?: Archetype;
  /** Output language for all user-facing copy. Defaults to English. */
  language?: Language;
}

function buildUserMessage(input: GenerateInput): string {
  const lang = input.language ?? "en";
  return [
    "# Output language",
    `Write ALL user-facing copy in ${LANGUAGE_AI_NAMES[lang]}. This includes: hero.eyebrow, hero.headline, hero.subheadline, why_love.title + why_love.body, atmosphere.copy, signature.description, best_for.occasion + best_for.why, faq.question + faq.answer, final_cta.headline + final_cta.body, brand.tagline, attribution. EXCEPTIONS — keep in their ORIGINAL language without translating: brand.name (proper noun), testimonials.text (verbatim from reviews), signature.name (verbatim dish/drink names from reviews), atmosphere.labels (use whatever language matches the analysis input).`,
    "",
    "# Business archetype",
    buildArchetypeBrief(input.archetype ?? DEFAULT_ARCHETYPE),
    "",
    "# Business",
    JSON.stringify(input.business, null, 2),
    "",
    "# Analysis (use as the source of truth for claims)",
    JSON.stringify(input.analysis, null, 2),
    "",
    "# Verbatim review excerpts (you may quote these in testimonials)",
    input.review_excerpts.map((e, i) => `[${i + 1}] ${e}`).join("\n"),
    "",
    "Produce the SiteContent JSON now. Output JSON only — no prose, no markdown fences.",
  ].join("\n");
}

export async function generateSiteContent(
  input: GenerateInput,
): Promise<SiteContent> {
  const client = anthropic();

  const run = async (extraNote?: string): Promise<unknown> => {
    const userContent = extraNote
      ? `${buildUserMessage(input)}\n\n# Important\n${extraNote}`
      : buildUserMessage(input);

    const response = await client.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: 6000,
      system: [
        {
          type: "text",
          text: GENERATION_SYSTEM,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: userContent }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Empty model response");
    }
    return extractJson(textBlock.text);
  };

  const raw = await run();
  const parsed = SiteContentSchema.safeParse(raw);
  if (parsed.success) return parsed.data;

  const retryRaw = await run(
    `Your previous output failed schema validation. Fix these issues and return JSON only:\n${parsed.error.message}`,
  );
  const retryParsed = SiteContentSchema.safeParse(retryRaw);
  if (retryParsed.success) return retryParsed.data;

  throw new Error(
    `Site content JSON failed validation: ${retryParsed.error.message}`,
  );
}
