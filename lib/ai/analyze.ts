import { anthropic, ANTHROPIC_MODEL } from "@/lib/anthropic";
import { ANALYSIS_SYSTEM } from "./prompts";
import { buildArchetypeBrief } from "./archetypeGuidance";
import { AnalysisSchema, type Analysis } from "./schemas";
import { extractJson } from "./json";
import { LANGUAGE_AI_NAMES, type Language } from "@/lib/i18n";
import { DEFAULT_ARCHETYPE, type Archetype } from "@/lib/business/taxonomy";

export interface AnalyzeInput {
  business: {
    name: string;
    category?: string;
    city?: string;
    country?: string;
  };
  reviews: Array<{
    text: string;
    rating?: number;
    author?: string;
  }>;
  /** Resolved business archetype, steers what to extract + vocabulary. */
  archetype?: Archetype;
  /** Output language for analysis fields. Defaults to English. */
  language?: Language;
}

function buildUserMessage(input: AnalyzeInput): string {
  const lines: string[] = [];
  const lang = input.language ?? "en";
  lines.push("# Output language");
  lines.push(
    `Write all output in ${LANGUAGE_AI_NAMES[lang]}. This includes themes, summaries, persona names, atmosphere labels, atmosphere summary, best_for occasions, and risk recommendations. EXCEPTIONS — keep in their original language without translating: evidence excerpts (verbatim from reviews) and signature_experiences (verbatim dish/drink/moment names from reviews).`,
  );
  lines.push("");
  lines.push("# Business archetype");
  lines.push(buildArchetypeBrief(input.archetype ?? DEFAULT_ARCHETYPE));
  lines.push("");
  lines.push("# Business profile");
  lines.push(JSON.stringify(input.business, null, 2));
  lines.push("");
  lines.push("# Reviews");
  input.reviews.forEach((r, i) => {
    const rating = r.rating ? `${r.rating}★` : "—";
    const author = r.author ? r.author : "anonymous";
    lines.push(`[${i + 1}] (${rating}, ${author}) ${r.text}`);
  });
  lines.push("");
  lines.push(
    "Produce the analysis JSON now. Output JSON only — no prose, no markdown fences.",
  );
  return lines.join("\n");
}

export async function analyzeReviews(input: AnalyzeInput): Promise<Analysis> {
  if (input.reviews.length === 0) {
    throw new Error("No reviews supplied to analyzeReviews");
  }

  const client = anthropic();

  const run = async (extraNote?: string): Promise<unknown> => {
    const userContent = extraNote
      ? `${buildUserMessage(input)}\n\n# Important\n${extraNote}`
      : buildUserMessage(input);

    const response = await client.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: 4096,
      system: [
        {
          type: "text",
          text: ANALYSIS_SYSTEM,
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

  // First attempt.
  const raw = await run();
  const parsed = AnalysisSchema.safeParse(raw);
  if (parsed.success) return parsed.data;

  // One retry with validation errors fed back.
  const retryRaw = await run(
    `Your previous output failed schema validation. Fix these issues and return JSON only:\n${parsed.error.message}`,
  );
  const retryParsed = AnalysisSchema.safeParse(retryRaw);
  if (retryParsed.success) return retryParsed.data;

  throw new Error(`Analysis JSON failed validation: ${retryParsed.error.message}`);
}
