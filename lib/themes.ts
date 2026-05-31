// Customer-site color themes. Each theme defines an accent color used
// across the generated site (section eyebrows, source-quote borders,
// signature kind labels, FAQ "+", link decorations) plus an "onAccent"
// text color for surfaces filled with the accent (primary CTA).
//
// To add a theme: extend the Theme union, add it to SUPPORTED_THEMES,
// add an entry in THEMES, update the migration's CHECK constraint, and
// update the Zod enum in lib/ai/schemas.ts.

export type Theme =
  | "teal"
  | "blue"
  | "purple"
  | "pink"
  | "red"
  | "orange"
  | "amber";

export const SUPPORTED_THEMES: Theme[] = [
  "teal",
  "blue",
  "purple",
  "pink",
  "red",
  "orange",
  "amber",
];

export const DEFAULT_THEME: Theme = "teal";

export interface ThemeDef {
  /** Display label shown in the picker. */
  label: string;
  /** Primary accent — used everywhere --color-ember is referenced. */
  accent: string;
  /** Text color that lands ON the accent (for primary CTA fill). */
  onAccent: string;
}

export const THEMES: Record<Theme, ThemeDef> = {
  teal: {
    label: "Teal",
    accent: "oklch(0.58 0.13 200)",
    onAccent: "#ffffff",
  },
  blue: {
    label: "Blue",
    accent: "oklch(0.55 0.18 250)",
    onAccent: "#ffffff",
  },
  purple: {
    label: "Purple",
    accent: "oklch(0.55 0.20 290)",
    onAccent: "#ffffff",
  },
  pink: {
    label: "Pink",
    accent: "oklch(0.62 0.20 0)",
    onAccent: "#ffffff",
  },
  red: {
    label: "Red",
    accent: "oklch(0.55 0.22 25)",
    onAccent: "#ffffff",
  },
  orange: {
    label: "Orange",
    accent: "oklch(0.65 0.19 50)",
    onAccent: "#ffffff",
  },
  amber: {
    label: "Amber",
    accent: "oklch(0.78 0.15 80)",
    // Amber is light enough that white text fails contrast — use dark ink.
    onAccent: "oklch(0.22 0.04 265)",
  },
};

export function getTheme(theme?: Theme | null): ThemeDef {
  return THEMES[theme ?? DEFAULT_THEME];
}
