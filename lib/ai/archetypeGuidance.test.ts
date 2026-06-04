import { describe, expect, it } from "vitest";
import { buildArchetypeBrief } from "./archetypeGuidance";
import { ANALYSIS_SYSTEM, GENERATION_SYSTEM } from "./prompts";
import { ARCHETYPES, type Archetype } from "@/lib/business/taxonomy";

describe("system prompts are genericized", () => {
  it("no longer hardcode hospitality framing", () => {
    expect(ANALYSIS_SYSTEM).not.toMatch(/hospitality/i);
    expect(GENERATION_SYSTEM).not.toMatch(/hospitality/i);
    // The old fixed "Restaurant / Bar / Café tone calibration" block is gone.
    expect(GENERATION_SYSTEM).not.toMatch(/Tone calibration by venue type/i);
  });

  it("reference the archetype brief and local-business framing", () => {
    expect(ANALYSIS_SYSTEM).toMatch(/local business/i);
    expect(GENERATION_SYSTEM).toMatch(/archetype/i);
  });

  it("still enforce the core grounding + formatting rules", () => {
    expect(GENERATION_SYSTEM).toMatch(/NEVER invent/i);
    expect(GENERATION_SYSTEM).toMatch(/em dash/i);
    expect(GENERATION_SYSTEM).toMatch(/JSON/);
  });

  it("document the widened signature + CTA kinds", () => {
    expect(GENERATION_SYSTEM).toContain('"service"');
    expect(GENERATION_SYSTEM).toContain('"product"');
    expect(GENERATION_SYSTEM).toContain('"book"');
    expect(GENERATION_SYSTEM).toContain('"quote"');
  });
});

describe("buildArchetypeBrief", () => {
  const ids = Object.keys(ARCHETYPES) as Archetype[];

  it.each(ids)("%s produces a non-empty, labeled brief", (id) => {
    const brief = buildArchetypeBrief(id);
    expect(brief.length).toBeGreaterThan(40);
    expect(brief).toContain(ARCHETYPES[id].label);
  });

  it("tells atmosphere-hiding verticals not to write ambiance", () => {
    expect(buildArchetypeBrief("home_trade")).toMatch(/does NOT use an Atmosphere/i);
    expect(buildArchetypeBrief("professional")).toMatch(/does NOT use an Atmosphere/i);
    expect(buildArchetypeBrief("health")).toMatch(/does NOT use an Atmosphere/i);
  });

  it("tells atmosphere-showing verticals ambiance matters", () => {
    expect(buildArchetypeBrief("food_drink")).toMatch(/Atmosphere\/ambiance matters/i);
    expect(buildArchetypeBrief("lodging")).toMatch(/Atmosphere\/ambiance matters/i);
  });

  it("uses vertical-specific vocabulary", () => {
    expect(buildArchetypeBrief("food_drink")).toMatch(/dishes|drinks/i);
    expect(buildArchetypeBrief("beauty_grooming")).toMatch(/treatments/i);
    expect(buildArchetypeBrief("home_trade")).toMatch(/jobs|services/i);
    // Cross-contamination guard: a law firm brief must not mention food words.
    expect(buildArchetypeBrief("professional")).not.toMatch(/\bdish(es)?\b|\bmenu\b/i);
  });

  it("embeds the renderer's section titles so copy matches headings", () => {
    expect(buildArchetypeBrief("food_drink")).toContain(
      ARCHETYPES.food_drink.signature.title.en,
    );
    expect(buildArchetypeBrief("retail")).toContain(
      ARCHETYPES.retail.signature.title.en,
    );
  });
});
