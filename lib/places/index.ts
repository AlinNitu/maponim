// Single entry point for the Places provider.
// Swap implementations here when adding Google Business Profile OAuth, etc.

import { googlePlaces } from "./google";
import type { PlacesProvider } from "./types";

export const places: PlacesProvider = googlePlaces;

export * from "./types";
