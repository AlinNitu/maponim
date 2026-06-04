// Per-archetype guidance injected into the analysis/generation user messages.
// The system prompts stay static (cache-friendly); this brief is the dynamic,
// business-type-specific steer. English only — it instructs the model, separate
// from the output language.

import { getArchetype, type Archetype } from "@/lib/business/taxonomy";

interface Guidance {
  /** How the copy should sound for this vertical. */
  voice: string;
  /** What counts as a "signature offering" and what to emphasize. */
  focus: string;
}

const GUIDANCE: Record<Archetype, Guidance> = {
  food_drink: {
    voice: "Appetite-forward, sensory, evocative, warm and inviting.",
    focus:
      "Signature offerings are dishes, drinks, and standout menu items. Emphasize flavor, freshness, atmosphere, and the occasions people come for (date night, brunch, drinks with friends).",
  },
  beauty_grooming: {
    voice: "Polished, caring, and confidence-boosting.",
    focus:
      "Signature offerings are treatments and services (cuts, color, nails, facials, grooming). Emphasize skill and experience, the results, and how clients look and feel afterward.",
  },
  fitness: {
    voice: "Energetic, motivating, and welcoming to all levels.",
    focus:
      "Signature offerings are classes, programs, and training styles. Emphasize results, community, coaching quality, and who it suits (beginners, strength, recovery).",
  },
  health: {
    voice: "Reassuring, professional, trustworthy, and clear.",
    focus:
      "Signature offerings are services and treatments. Emphasize expertise, care, comfort, and outcomes. Avoid hype; build confidence. Ambiance is not a selling point here.",
  },
  retail: {
    voice: "Inviting and tasteful, with a sense of discovery.",
    focus:
      "Signature offerings are products, ranges, and bestsellers. Emphasize selection, quality, value, and what makes the shop worth a visit.",
  },
  professional: {
    voice: "Credible, clear, and confidence-inspiring. No fluff.",
    focus:
      "Signature offerings are services and areas of expertise. Emphasize outcomes, reliability, and trust. Do not describe ambiance.",
  },
  home_trade: {
    voice: "Straightforward, dependable, and reassuring.",
    focus:
      "Signature offerings are the services/jobs the business does. Emphasize reliability, responsiveness, quality of work, fair pricing, and getting the problem solved. Do not describe ambiance.",
  },
  auto: {
    voice: "Honest, capable, and no-nonsense.",
    focus:
      "Signature offerings are services (repairs, maintenance, detailing). Emphasize trustworthiness, fair pricing, turnaround, and expertise.",
  },
  events_venue: {
    voice: "Memorable, polished, and aspirational.",
    focus:
      "Signature offerings are packages, spaces, and services. Emphasize the experience, the setting, and the occasions it is perfect for (weddings, parties, corporate).",
  },
  lodging: {
    voice: "Welcoming, restful, and evocative of place.",
    focus:
      "Signature offerings are rooms, amenities, and the setting. Emphasize comfort, location, and who the stay suits (couples, families, business travelers).",
  },
  education: {
    voice: "Encouraging, knowledgeable, and supportive.",
    focus:
      "Signature offerings are lessons, courses, and programs. Emphasize progress, teaching quality, and who it is for (ages, levels, goals).",
  },
  generic: {
    voice: "Warm, clear, and specific to what customers actually praise.",
    focus:
      "Signature offerings are whatever the business is known for in its reviews. Emphasize its real strengths and what makes customers return.",
  },
};

/**
 * Build the per-business archetype brief. Combines hand-written voice/focus
 * guidance with facts derived from the taxonomy (section titles, whether the
 * atmosphere section applies) so the model's output matches what the renderer
 * will show.
 */
export function buildArchetypeBrief(archetype: Archetype): string {
  const def = getArchetype(archetype);
  const g = GUIDANCE[archetype];

  const atmosphereNote =
    def.atmosphere === "hide"
      ? "This business type does NOT use an Atmosphere/ambiance section. Leave atmosphere.labels empty and keep atmosphere.copy short and factual; do not invent vivid ambiance."
      : def.atmosphere === "optional"
        ? "Include atmosphere/ambiance only if reviews clearly describe the space; otherwise keep atmosphere.labels empty and atmosphere.copy brief."
        : "Atmosphere/ambiance matters here. Describe the space vividly when reviews support it.";

  return [
    `This business is a ${def.label}.`,
    `Voice: ${g.voice}`,
    `Focus: ${g.focus}`,
    `In the generated site, the offerings section is titled "${def.signature.title.en}" and the situations section is titled "${def.bestFor.title.en}". Write content that fits those headings.`,
    atmosphereNote,
    `Use vocabulary appropriate to a ${def.label}. Do not borrow words from unrelated industries (for example, never use food or dining words unless this is a food and drink business).`,
  ].join("\n");
}
