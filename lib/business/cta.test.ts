import { describe, expect, it } from "vitest";
import { hrefForKind, resolveCta, type AvailableLinks } from "./cta";
import { getArchetype } from "./taxonomy";

describe("hrefForKind", () => {
  const full: AvailableLinks = {
    reservation: "https://book.example",
    order: "https://order.example",
    website: "https://example.com",
    googleMaps: "https://maps.example",
    phone: "+44 113 555 0100",
    directions: "https://dir.example",
  };

  it("reserve/book prefer the reservation link", () => {
    expect(hrefForKind("reserve", full)).toBe("https://book.example");
    expect(hrefForKind("book", full)).toBe("https://book.example");
  });

  it("order/shop prefer the order link", () => {
    expect(hrefForKind("shop", full)).toBe("https://order.example");
    expect(hrefForKind("order", full)).toBe("https://order.example");
  });

  it("call resolves to a tel: link", () => {
    expect(hrefForKind("call", { phone: "+44 113 555 0100" })).toBe(
      "tel:+44113555 0100".replace(/\s+/g, ""),
    );
  });

  it("quote/contact prefer website then phone", () => {
    expect(hrefForKind("quote", { website: "https://w" })).toBe("https://w");
    expect(hrefForKind("contact", { phone: "0100" })).toBe("tel:0100");
  });

  it("book falls back through website then phone when no reservation link", () => {
    expect(hrefForKind("book", { website: "https://w" })).toBe("https://w");
    expect(hrefForKind("book", { phone: "0100" })).toBe("tel:0100");
  });

  it("returns undefined when nothing fits", () => {
    expect(hrefForKind("quote", {})).toBeUndefined();
    expect(hrefForKind("directions", {})).toBeUndefined();
  });
});

describe("resolveCta with real archetypes", () => {
  it("food_drink primary -> Reserve a table from booking link", () => {
    const cta = resolveCta(
      getArchetype("food_drink").primaryCta,
      { reservation: "https://book", phone: "0100" },
      "en",
    );
    expect(cta).toEqual({
      label: "Reserve a table",
      href: "https://book",
      kind: "reserve",
    });
  });

  it("home_trade primary -> Get a free quote via phone when no website", () => {
    const cta = resolveCta(
      getArchetype("home_trade").primaryCta,
      { phone: "0100" },
      "en",
    );
    expect(cta).toEqual({
      label: "Get a free quote",
      href: "tel:0100",
      kind: "quote",
    });
  });

  it("localizes the label", () => {
    const cta = resolveCta(
      getArchetype("food_drink").primaryCta,
      { reservation: "https://book" },
      "es",
    );
    expect(cta?.label).toBe("Reservar mesa");
  });

  it("returns undefined when the business has no suitable link", () => {
    // professional primary is contact -> needs website or phone
    expect(
      resolveCta(getArchetype("professional").primaryCta, {}, "en"),
    ).toBeUndefined();
  });
});
