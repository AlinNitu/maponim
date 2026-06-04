// Single source of truth for site-wide hardcoded strings, indexed by language.
//
// To add a new language: extend the Language union, add it to
// SUPPORTED_LANGUAGES + LANGUAGE_LABELS, fill in a translations object, and
// add it to STRINGS. Nothing else in the codebase needs to change.

export type Language = "en" | "es";

export const SUPPORTED_LANGUAGES: Language[] = ["en", "es"];
export const DEFAULT_LANGUAGE: Language = "en";

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  es: "Español",
};

/** The label the AI uses internally to instruct itself which language to write. */
export const LANGUAGE_AI_NAMES: Record<Language, string> = {
  en: "English",
  es: "Spanish (neutral castellano, no regionalisms)",
};

interface Strings {
  sections: {
    whyLove: { eyebrow: string; title: string };
    atmosphere: { eyebrow: string; title: string };
    gallery: { eyebrow: string; title: string };
    signature: { eyebrow: string; title: string };
    bestFor: { eyebrow: string; title: string };
    testimonials: { eyebrow: string; title: string };
    practical: { eyebrow: string; title: string };
    faq: { eyebrow: string; title: string };
  };
  practical: {
    address: string;
    phone: string;
    hours: string;
    reservations: string;
    bookATable: string;
    orderOnline: string;
    orderNow: string;
    followUs: string;
    mapAlt: string;
  };
  hero: {
    seeMorePhotos: string;
  };
  testimonials: {
    anonymousAuthor: string;
  };
  signatureKind: {
    dish: string;
    drink: string;
    product: string;
    service: string;
    experience: string;
    feature: string;
    vibe: string;
  };
  ctas: {
    reserveATable: string;
    orderOnline: string;
    getDirections: string;
  };
  footer: {
    placeDataPoweredBy: string;
    siteBy: string;
  };
  watermark: {
    builtWith: string;
  };
}

const EN: Strings = {
  sections: {
    whyLove: { eyebrow: "What customers say", title: "Why people love us" },
    atmosphere: { eyebrow: "The space", title: "Atmosphere" },
    gallery: { eyebrow: "Take a look", title: "Gallery" },
    signature: { eyebrow: "Don't miss", title: "Signature experiences" },
    bestFor: { eyebrow: "When to visit", title: "Best for" },
    testimonials: { eyebrow: "From real customers", title: "What they say" },
    practical: { eyebrow: "Plan your visit", title: "Practical info" },
    faq: { eyebrow: "Good to know", title: "Frequently asked" },
  },
  practical: {
    address: "Address",
    phone: "Phone",
    hours: "Hours",
    reservations: "Reservations",
    bookATable: "Book a table",
    orderOnline: "Order online",
    orderNow: "Order now",
    followUs: "Follow us",
    mapAlt: "Map",
  },
  hero: {
    seeMorePhotos: "See more photos",
  },
  testimonials: {
    anonymousAuthor: "A customer",
  },
  signatureKind: {
    dish: "Dish",
    drink: "Drink",
    product: "Product",
    service: "Service",
    experience: "Experience",
    feature: "Feature",
    vibe: "Vibe",
  },
  ctas: {
    reserveATable: "Reserve a table",
    orderOnline: "Order online",
    getDirections: "Get directions",
  },
  footer: {
    placeDataPoweredBy: "Place data powered by Google.",
    siteBy: "Site by",
  },
  watermark: {
    builtWith: "Built with Maponim",
  },
};

const ES: Strings = {
  sections: {
    whyLove: { eyebrow: "Lo que dicen los clientes", title: "Por qué nos quieren" },
    atmosphere: { eyebrow: "El espacio", title: "Ambiente" },
    gallery: { eyebrow: "Echa un vistazo", title: "Galería" },
    signature: { eyebrow: "No te lo pierdas", title: "Experiencias destacadas" },
    bestFor: { eyebrow: "Cuándo visitarnos", title: "Ideal para" },
    testimonials: { eyebrow: "De clientes reales", title: "Lo que dicen" },
    practical: { eyebrow: "Planifica tu visita", title: "Información práctica" },
    faq: { eyebrow: "Bueno saber", title: "Preguntas frecuentes" },
  },
  practical: {
    address: "Dirección",
    phone: "Teléfono",
    hours: "Horario",
    reservations: "Reservas",
    bookATable: "Reservar mesa",
    orderOnline: "Pedir online",
    orderNow: "Pedir ahora",
    followUs: "Síguenos",
    mapAlt: "Mapa",
  },
  hero: {
    seeMorePhotos: "Ver más fotos",
  },
  testimonials: {
    anonymousAuthor: "Un cliente",
  },
  signatureKind: {
    dish: "Plato",
    drink: "Bebida",
    product: "Producto",
    service: "Servicio",
    experience: "Experiencia",
    feature: "Destacado",
    vibe: "Ambiente",
  },
  ctas: {
    reserveATable: "Reservar mesa",
    orderOnline: "Pedir online",
    getDirections: "Cómo llegar",
  },
  footer: {
    placeDataPoweredBy: "Datos del lugar de Google.",
    siteBy: "Web creada con",
  },
  watermark: {
    builtWith: "Creado con Maponim",
  },
};

export const STRINGS: Record<Language, Strings> = { en: EN, es: ES };

export function getStrings(language?: Language | null): Strings {
  return STRINGS[language ?? DEFAULT_LANGUAGE];
}

// Country signals that should default the site to Spanish. We accept both
// ISO 3166-1 alpha-2 codes and the English country names that Google Places
// typically returns, since we don't normalise these at intake.
const SPANISH_COUNTRIES = new Set<string>([
  // ISO codes
  "ES", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO",
  "DO", "HN", "PY", "SV", "NI", "CR", "PA", "UY", "PR", "GQ",
  // English names
  "Spain",
  "Mexico",
  "Argentina",
  "Colombia",
  "Chile",
  "Peru",
  "Venezuela",
  "Ecuador",
  "Guatemala",
  "Cuba",
  "Bolivia",
  "Dominican Republic",
  "Honduras",
  "Paraguay",
  "El Salvador",
  "Nicaragua",
  "Costa Rica",
  "Panama",
  "Uruguay",
  "Puerto Rico",
  "Equatorial Guinea",
]);

export function smartDefaultLanguage(country?: string | null): Language {
  if (!country) return DEFAULT_LANGUAGE;
  return SPANISH_COUNTRIES.has(country.trim()) ? "es" : DEFAULT_LANGUAGE;
}
