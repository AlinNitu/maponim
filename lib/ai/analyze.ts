import { anthropic, ANTHROPIC_MODEL } from "@/lib/anthropic";
import { ANALYSIS_SYSTEM } from "./prompts";
import { AnalysisSchema, type Analysis } from "./schemas";
import { extractJson } from "./json";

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
}

function buildUserMessage(input: AnalyzeInput): string {
  const lines: string[] = [];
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
