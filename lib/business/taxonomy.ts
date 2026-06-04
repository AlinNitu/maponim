// Business archetypes (Phase 1 of the "any business" pivot).
//
// An archetype is the bridge between "any category" and a specific, on-brand
// generated site. Each business resolves to exactly one archetype (auto-detected
// from Google Places types, then free-text category, then a generic fallback),
// and the archetype drives the CTA verbs, the "signature" / "best for" section
// labels, and whether the Atmosphere section renders.
//
// Labels live here (localized en/es) so this file is the single, self-contained
// vocabulary table — the renderer, build route, and AI prompts all read from it.
// See docs/archetypes.md for the spec.

import type { Language } from "@/lib/i18n";

// Runtime list (drives the Zod enum in lib/ai/schemas.ts). Keep in sync with
// ARCHETYPES below.
export const ARCHETYPE_IDS = [
  "food_drink",
  "beauty_grooming",
  "fitness",
  "health",
  "retail",
  "professional",
  "home_trade",
  "auto",
  "events_venue",
  "lodging",
  "education",
  "generic",
] as const;

export type Archetype = (typeof ARCHETYPE_IDS)[number];

// Conversion action kinds. Superset of the current SiteContent CTA enum; the
// Zod schema gets widened to match in Phase 2.
export type CtaKind =
  | "reserve"
  | "order"
  | "book"
  | "shop"
  | "quote"
  | "contact"
  | "call"
  | "directions"
  | "menu"
  | "website"
  | "custom";

export type AtmosphereVisibility = "show" | "hide" | "optional";

/** A user-facing string in every supported language. */
type L = Record<Language, string>;

export interface CtaSpec {
  kind: CtaKind;
  label: L;
}

export interface ArchetypeDef {
  id: Archetype;
  /** Internal display label (admin/debug only, not shown to visitors). */
  label: string;
  /** Preferred primary conversion action. */
  primaryCta: CtaSpec;
  /** Preferred secondary action (used when its link is available). */
  secondaryCta: CtaSpec;
  /** Labels for the "signature offerings" section in this vertical. */
  signature: { eyebrow: L; title: L };
  /** Labels for the "best for" section in this vertical. */
  bestFor: { eyebrow: L; title: L };
  /** Whether the Atmosphere section renders for this vertical. */
  atmosphere: AtmosphereVisibility;
  /** Google Places `types` tokens that map here (specific tokens only). */
  placesTypes: string[];
  /** Lowercased substrings of a free-text category that map here (fallback). */
  categoryKeywords: string[];
}

export const DEFAULT_ARCHETYPE: Archetype = "generic";

// Order matters: resolution by free-text keyword returns the first match, so
// more specific verticals are listed before broader ones, with `generic` last.
export const ARCHETYPES: Record<Archetype, ArchetypeDef> = {
  food_drink: {
    id: "food_drink",
    label: "Food & Drink",
    primaryCta: {
      kind: "reserve",
      label: { en: "Reserve a table", es: "Reservar mesa" },
    },
    secondaryCta: {
      kind: "directions",
      label: { en: "Get directions", es: "Cómo llegar" },
    },
    signature: {
      eyebrow: { en: "Don't miss", es: "No te lo pierdas" },
      title: {
        en: "Signature dishes & drinks",
        es: "Platos y bebidas destacados",
      },
    },
    bestFor: {
      eyebrow: { en: "When to visit", es: "Cuándo visitarnos" },
      title: { en: "Best for", es: "Ideal para" },
    },
    atmosphere: "show",
    placesTypes: [
      "restaurant",
      "bar",
      "cafe",
      "coffee_shop",
      "bakery",
      "meal_takeaway",
      "meal_delivery",
      "ice_cream_shop",
      "wine_bar",
      "pub",
      "brewery",
    ],
    categoryKeywords: [
      "restaurant",
      "bar",
      "cafe",
      "café",
      "coffee",
      "bakery",
      "bistro",
      "pub",
      "brewery",
      "diner",
      "eatery",
      "pizzeria",
      "grill",
    ],
  },
  beauty_grooming: {
    id: "beauty_grooming",
    label: "Beauty & Grooming",
    primaryCta: {
      kind: "book",
      label: { en: "Book an appointment", es: "Reservar cita" },
    },
    secondaryCta: {
      kind: "call",
      label: { en: "Call us", es: "Llámanos" },
    },
    signature: {
      eyebrow: { en: "What we offer", es: "Lo que ofrecemos" },
      title: { en: "Signature treatments", es: "Tratamientos destacados" },
    },
    bestFor: {
      eyebrow: { en: "When to book", es: "Cuándo reservar" },
      title: { en: "Great for", es: "Ideal para" },
    },
    atmosphere: "show",
    placesTypes: [
      "hair_care",
      "hair_salon",
      "beauty_salon",
      "nail_salon",
      "spa",
      "barber_shop",
      "tattoo_parlor",
      "skin_care_clinic",
    ],
    categoryKeywords: [
      "salon",
      "barber",
      "hair",
      "nail",
      "spa",
      "beauty",
      "tattoo",
      "lash",
      "brow",
      "makeup",
      "skincare",
      "grooming",
    ],
  },
  fitness: {
    id: "fitness",
    label: "Fitness & Studios",
    primaryCta: {
      kind: "book",
      label: { en: "Book a class", es: "Reservar clase" },
    },
    secondaryCta: {
      kind: "directions",
      label: { en: "Get directions", es: "Cómo llegar" },
    },
    signature: {
      eyebrow: { en: "What we offer", es: "Lo que ofrecemos" },
      title: { en: "Classes & programs", es: "Clases y programas" },
    },
    bestFor: {
      eyebrow: { en: "Who it's for", es: "Para quién es" },
      title: { en: "Great for", es: "Ideal para" },
    },
    atmosphere: "show",
    placesTypes: [
      "gym",
      "fitness_center",
      "yoga_studio",
      "pilates_studio",
      "martial_arts_school",
      "dance_school",
    ],
    categoryKeywords: [
      "gym",
      "fitness",
      "yoga",
      "pilates",
      "crossfit",
      "martial",
      "boxing",
      "dance",
      "workout",
    ],
  },
  health: {
    id: "health",
    label: "Health & Care",
    primaryCta: {
      kind: "book",
      label: { en: "Book an appointment", es: "Reservar cita" },
    },
    secondaryCta: {
      kind: "call",
      label: { en: "Call us", es: "Llámanos" },
    },
    signature: {
      eyebrow: { en: "What we offer", es: "Lo que ofrecemos" },
      title: { en: "Services & treatments", es: "Servicios y tratamientos" },
    },
    bestFor: {
      eyebrow: { en: "How we help", es: "Cómo ayudamos" },
      title: { en: "We help with", es: "Te ayudamos con" },
    },
    atmosphere: "hide",
    placesTypes: [
      "dentist",
      "dental_clinic",
      "doctor",
      "physiotherapist",
      "chiropractor",
      "veterinary_care",
      "medical_clinic",
      "optometrist",
    ],
    categoryKeywords: [
      "dental",
      "dentist",
      "clinic",
      "doctor",
      "medical",
      "physio",
      "chiro",
      "vet",
      "veterinary",
      "optometry",
      "therapy",
      "wellness",
    ],
  },
  retail: {
    id: "retail",
    label: "Shops & Retail",
    primaryCta: {
      kind: "shop",
      label: { en: "Shop now", es: "Comprar ahora" },
    },
    secondaryCta: {
      kind: "directions",
      label: { en: "Visit us", es: "Visítanos" },
    },
    signature: {
      eyebrow: { en: "Don't miss", es: "No te lo pierdas" },
      title: { en: "Bestsellers", es: "Más vendidos" },
    },
    bestFor: {
      eyebrow: { en: "Find your fit", es: "Encuentra lo tuyo" },
      title: { en: "Perfect for", es: "Perfecto para" },
    },
    atmosphere: "optional",
    placesTypes: [
      "store",
      "clothing_store",
      "shoe_store",
      "book_store",
      "florist",
      "jewelry_store",
      "furniture_store",
      "electronics_store",
      "gift_shop",
      "pet_store",
      "bicycle_store",
      "hardware_store",
    ],
    categoryKeywords: [
      "shop",
      "store",
      "boutique",
      "retail",
      "market",
      "florist",
      "jewelry",
      "jeweller",
      "books",
      "gift",
    ],
  },
  professional: {
    id: "professional",
    label: "Professional Services",
    primaryCta: {
      kind: "contact",
      label: { en: "Book a consultation", es: "Reservar consulta" },
    },
    secondaryCta: {
      kind: "call",
      label: { en: "Call us", es: "Llámanos" },
    },
    signature: {
      eyebrow: { en: "What we do", es: "Lo que hacemos" },
      title: { en: "Services", es: "Servicios" },
    },
    bestFor: {
      eyebrow: { en: "How we help", es: "Cómo ayudamos" },
      title: { en: "We help with", es: "Te ayudamos con" },
    },
    atmosphere: "hide",
    placesTypes: [
      "lawyer",
      "accounting",
      "real_estate_agency",
      "insurance_agency",
      "consultant",
      "financial_planner",
      "marketing_agency",
    ],
    categoryKeywords: [
      "law",
      "lawyer",
      "attorney",
      "account",
      "consult",
      "agency",
      "real estate",
      "insurance",
      "finance",
      "marketing",
      "notary",
    ],
  },
  home_trade: {
    id: "home_trade",
    label: "Home & Trade",
    primaryCta: {
      kind: "quote",
      label: { en: "Get a free quote", es: "Pide presupuesto" },
    },
    secondaryCta: {
      kind: "call",
      label: { en: "Call now", es: "Llama ahora" },
    },
    signature: {
      eyebrow: { en: "What we do", es: "Lo que hacemos" },
      title: { en: "Services we offer", es: "Servicios que ofrecemos" },
    },
    bestFor: {
      eyebrow: { en: "How we help", es: "Cómo ayudamos" },
      title: { en: "We help with", es: "Te ayudamos con" },
    },
    atmosphere: "hide",
    placesTypes: [
      "plumber",
      "electrician",
      "painter",
      "roofing_contractor",
      "general_contractor",
      "moving_company",
      "locksmith",
      "landscaping",
    ],
    categoryKeywords: [
      "plumb",
      "electric",
      "hvac",
      "contractor",
      "cleaning",
      "landscap",
      "roofing",
      "painter",
      "handyman",
      "locksmith",
      "pest",
    ],
  },
  auto: {
    id: "auto",
    label: "Automotive",
    primaryCta: {
      kind: "book",
      label: { en: "Book a service", es: "Reservar servicio" },
    },
    secondaryCta: {
      kind: "directions",
      label: { en: "Get directions", es: "Cómo llegar" },
    },
    signature: {
      eyebrow: { en: "What we do", es: "Lo que hacemos" },
      title: { en: "Services", es: "Servicios" },
    },
    bestFor: {
      eyebrow: { en: "What we handle", es: "Qué resolvemos" },
      title: { en: "We handle", es: "Resolvemos" },
    },
    atmosphere: "optional",
    placesTypes: [
      "car_repair",
      "car_wash",
      "car_dealer",
      "car_rental",
      "tire_shop",
      "auto_parts_store",
    ],
    categoryKeywords: [
      "auto",
      "car",
      "mechanic",
      "tire",
      "detailing",
      "dealership",
      "garage",
      "vehicle",
    ],
  },
  events_venue: {
    id: "events_venue",
    label: "Events & Venues",
    primaryCta: {
      kind: "contact",
      label: { en: "Check availability", es: "Consultar disponibilidad" },
    },
    secondaryCta: {
      kind: "directions",
      label: { en: "Get directions", es: "Cómo llegar" },
    },
    signature: {
      eyebrow: { en: "What we offer", es: "Lo que ofrecemos" },
      title: { en: "Packages & offerings", es: "Paquetes y servicios" },
    },
    bestFor: {
      eyebrow: { en: "Occasions", es: "Ocasiones" },
      title: { en: "Perfect for", es: "Perfecto para" },
    },
    atmosphere: "show",
    placesTypes: [
      "event_venue",
      "banquet_hall",
      "wedding_venue",
      "photographer",
      "event_planner",
    ],
    categoryKeywords: [
      "event",
      "venue",
      "wedding",
      "banquet",
      "photographer",
      "photography",
      "planner",
      "party",
    ],
  },
  lodging: {
    id: "lodging",
    label: "Stays & Lodging",
    primaryCta: {
      kind: "book",
      label: { en: "Book a stay", es: "Reservar estancia" },
    },
    secondaryCta: {
      kind: "directions",
      label: { en: "Get directions", es: "Cómo llegar" },
    },
    signature: {
      eyebrow: { en: "The stay", es: "La estancia" },
      title: { en: "Rooms & amenities", es: "Habitaciones y servicios" },
    },
    bestFor: {
      eyebrow: { en: "Who it's for", es: "Para quién es" },
      title: { en: "Great for", es: "Ideal para" },
    },
    atmosphere: "show",
    placesTypes: [
      "lodging",
      "hotel",
      "motel",
      "bed_and_breakfast",
      "resort_hotel",
      "guest_house",
      "hostel",
      "campground",
    ],
    categoryKeywords: [
      "hotel",
      "motel",
      "lodging",
      "inn",
      "b&b",
      "bed and breakfast",
      "hostel",
      "resort",
      "guest house",
      "accommodation",
    ],
  },
  education: {
    id: "education",
    label: "Lessons & Education",
    primaryCta: {
      kind: "book",
      label: { en: "Book a lesson", es: "Reservar clase" },
    },
    secondaryCta: {
      kind: "call",
      label: { en: "Call us", es: "Llámanos" },
    },
    signature: {
      eyebrow: { en: "What we offer", es: "Lo que ofrecemos" },
      title: { en: "Lessons & programs", es: "Clases y programas" },
    },
    bestFor: {
      eyebrow: { en: "Who it's for", es: "Para quién es" },
      title: { en: "Great for", es: "Ideal para" },
    },
    atmosphere: "optional",
    placesTypes: [
      "tutoring_service",
      "music_school",
      "driving_school",
      "language_school",
      "art_school",
    ],
    categoryKeywords: [
      "tutor",
      "lessons",
      "music school",
      "driving",
      "language",
      "coaching",
      "academy",
      "course",
    ],
  },
  generic: {
    id: "generic",
    label: "Local Business",
    primaryCta: {
      kind: "contact",
      label: { en: "Contact us", es: "Contáctanos" },
    },
    secondaryCta: {
      kind: "directions",
      label: { en: "Get directions", es: "Cómo llegar" },
    },
    signature: {
      eyebrow: { en: "What we offer", es: "Lo que ofrecemos" },
      title: { en: "What we offer", es: "Lo que ofrecemos" },
    },
    bestFor: {
      eyebrow: { en: "Good to know", es: "Bueno saber" },
      title: { en: "Great for", es: "Ideal para" },
    },
    atmosphere: "optional",
    placesTypes: [],
    categoryKeywords: [],
  },
};

// Resolution order for free-text keyword matching (specific → broad).
const RESOLUTION_ORDER: Archetype[] = [
  "food_drink",
  "beauty_grooming",
  "fitness",
  "health",
  "auto",
  "home_trade",
  "lodging",
  "events_venue",
  "education",
  "professional",
  "retail",
  "generic",
];

// token -> archetype, for O(1) Google Places type lookup.
const PLACES_TYPE_INDEX: Map<string, Archetype> = (() => {
  const index = new Map<string, Archetype>();
  for (const id of RESOLUTION_ORDER) {
    for (const token of ARCHETYPES[id].placesTypes) {
      if (!index.has(token)) index.set(token, id);
    }
  }
  return index;
})();

export function getArchetype(id: Archetype): ArchetypeDef {
  return ARCHETYPES[id];
}

/**
 * Whether the Atmosphere section should render for an archetype. "optional"
 * archetypes only show it when there is actual ambiance content to display.
 */
export function shouldShowAtmosphere(
  visibility: AtmosphereVisibility,
  hasContent: boolean,
): boolean {
  if (visibility === "hide") return false;
  if (visibility === "show") return true;
  return hasContent;
}

/**
 * Resolve a business to an archetype. Tries Google Places `types` first (most
 * reliable), then free-text category keywords, then falls back to `generic` so
 * it always returns something for any business.
 */
export function resolveArchetype(input: {
  placesTypes?: string[] | null;
  category?: string | null;
}): Archetype {
  for (const raw of input.placesTypes ?? []) {
    const hit = PLACES_TYPE_INDEX.get(raw.toLowerCase());
    if (hit) return hit;
  }

  const category = (input.category ?? "").toLowerCase().trim();
  if (category) {
    for (const id of RESOLUTION_ORDER) {
      if (id === "generic") continue;
      if (ARCHETYPES[id].categoryKeywords.some((k) => category.includes(k))) {
        return id;
      }
    }
  }

  return DEFAULT_ARCHETYPE;
}
