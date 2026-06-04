import { describe, expect, it } from "vitest";
import {
  ARCHETYPES,
  ARCHETYPE_IDS,
  DEFAULT_ARCHETYPE,
  getArchetype,
  resolveArchetype,
  shouldShowAtmosphere,
  type Archetype,
} from "./taxonomy";

describe("resolveArchetype — Google Places types", () => {
  const cases: Array<[string[], Archetype]> = [
    [["restaurant", "food", "point_of_interest"], "food_drink"],
    [["hair_care", "point_of_interest"], "beauty_grooming"],
    [["gym", "health"], "fitness"], // gym wins over the generic "health" token
    [["dentist", "health"], "health"],
    [["book_store", "store"], "retail"],
    [["lawyer"], "professional"],
    [["plumber"], "home_trade"],
    [["car_repair"], "auto"],
    [["lodging", "hotel"], "lodging"],
    [["event_venue"], "events_venue"],
    [["music_school"], "education"],
  ];
  it.each(cases)("%j -> %s", (types, expected) => {
    expect(resolveArchetype({ placesTypes: types })).toBe(expected);
  });
});

describe("resolveArchetype — free-text category fallback", () => {
  const cases: Array<[string, Archetype]> = [
    ["Yoga & Pilates Studio", "fitness"],
    ["Family Law Firm", "professional"],
    ["Artisan Bakery", "food_drink"],
    ["Tattoo Studio", "beauty_grooming"], // beauty wins over fitness "studio"
    ["Independent Bookshop", "retail"],
    ["Emergency Plumbing", "home_trade"],
  ];
  it.each(cases)("%s -> %s", (category, expected) => {
    expect(resolveArchetype({ category })).toBe(expected);
  });
});

describe("resolveArchetype — fallback", () => {
  it("returns generic for unknown category", () => {
    expect(resolveArchetype({ category: "totally unknown xyz" })).toBe(
      "generic",
    );
  });
  it("returns generic for no input", () => {
    expect(resolveArchetype({})).toBe(DEFAULT_ARCHETYPE);
  });
  it("prefers Places types over category", () => {
    expect(
      resolveArchetype({ placesTypes: ["gym"], category: "restaurant" }),
    ).toBe("fitness");
  });
});

describe("archetype definitions are well-formed", () => {
  const ids = Object.keys(ARCHETYPES) as Archetype[];

  it.each(ids)("%s has localized labels for en and es", (id) => {
    const def = getArchetype(id);
    for (const l of [
      def.primaryCta.label,
      def.secondaryCta.label,
      def.signature.eyebrow,
      def.signature.title,
      def.bestFor.eyebrow,
      def.bestFor.title,
    ]) {
      expect(l.en.length).toBeGreaterThan(0);
      expect(l.es.length).toBeGreaterThan(0);
    }
  });

  it("every def's id matches its key", () => {
    for (const id of ids) expect(getArchetype(id).id).toBe(id);
  });

  it("trades / professional / health hide the atmosphere section", () => {
    expect(getArchetype("home_trade").atmosphere).toBe("hide");
    expect(getArchetype("professional").atmosphere).toBe("hide");
    expect(getArchetype("health").atmosphere).toBe("hide");
  });

  it("hospitality + lodging show the atmosphere section", () => {
    expect(getArchetype("food_drink").atmosphere).toBe("show");
    expect(getArchetype("lodging").atmosphere).toBe("show");
  });

  it("ARCHETYPE_IDS matches the ARCHETYPES keys", () => {
    expect([...ARCHETYPE_IDS].sort()).toEqual(
      (Object.keys(ARCHETYPES) as Archetype[]).sort(),
    );
  });
});

describe("shouldShowAtmosphere", () => {
  it("'show' always renders, 'hide' never renders", () => {
    expect(shouldShowAtmosphere("show", false)).toBe(true);
    expect(shouldShowAtmosphere("hide", true)).toBe(false);
  });
  it("'optional' renders only with content", () => {
    expect(shouldShowAtmosphere("optional", true)).toBe(true);
    expect(shouldShowAtmosphere("optional", false)).toBe(false);
  });
});
