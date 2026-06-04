// Resolve archetype CTA specs into concrete hero buttons using whatever links a
// business actually has. The archetype decides the verb + label (e.g. "Get a
// free quote"); this picks the best href for that action from available links.

import type { Language } from "@/lib/i18n";
import type { CtaKind, CtaSpec } from "./taxonomy";

export interface AvailableLinks {
  /** Booking / reservation link. */
  reservation?: string;
  /** Order / shop link. */
  order?: string;
  website?: string;
  googleMaps?: string;
  /** Raw phone number (converted to a tel: link). */
  phone?: string;
  /** Pre-computed directions URL. */
  directions?: string;
}

export interface ResolvedCta {
  label: string;
  href: string;
  kind: CtaKind;
}

function telHref(phone?: string): string | undefined {
  const trimmed = phone?.trim();
  return trimmed ? `tel:${trimmed.replace(/\s+/g, "")}` : undefined;
}

/** Best available href for a given action kind, with sensible fallbacks. */
export function hrefForKind(
  kind: CtaKind,
  links: AvailableLinks,
): string | undefined {
  switch (kind) {
    case "reserve":
    case "book":
      return (
        links.reservation ||
        links.website ||
        telHref(links.phone) ||
        links.googleMaps
      );
    case "order":
    case "shop":
      return links.order || links.website;
    case "quote":
    case "contact":
      return links.website || telHref(links.phone);
    case "call":
      return telHref(links.phone) || links.website;
    case "directions":
      return links.directions || links.googleMaps;
    case "menu":
    case "website":
    case "custom":
      return links.website;
    default:
      return undefined;
  }
}

/** Resolve a CTA spec to a concrete button, or undefined if no link fits. */
export function resolveCta(
  spec: CtaSpec,
  links: AvailableLinks,
  lang: Language,
): ResolvedCta | undefined {
  const href = hrefForKind(spec.kind, links);
  if (!href) return undefined;
  return { label: spec.label[lang], href, kind: spec.kind };
}
