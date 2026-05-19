import { assertEnv } from "@/lib/utils";
import type {
  LocationBias,
  PlaceDetails,
  PlacePhoto,
  PlaceReview,
  PlaceSummary,
  PlacesProvider,
} from "./types";

const BASE = "https://places.googleapis.com/v1";

function key() {
  return assertEnv("GOOGLE_PLACES_API_KEY");
}

interface GooglePlace {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  primaryTypeDisplayName?: { text: string };
  rating?: number;
  userRatingCount?: number;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  addressComponents?: Array<{
    types: string[];
    longText: string;
    shortText: string;
  }>;
  reviews?: Array<{
    name?: string;
    text?: { text?: string; languageCode?: string };
    originalText?: { text?: string; languageCode?: string };
    rating?: number;
    publishTime?: string;
    authorAttribution?: { displayName?: string };
  }>;
  photos?: Array<{
    name: string;
    widthPx?: number;
    heightPx?: number;
    authorAttributions?: Array<{
      displayName?: string;
      uri?: string;
      photoUri?: string;
    }>;
  }>;
}

function toSummary(p: GooglePlace): PlaceSummary {
  return {
    id: p.id,
    name: p.displayName?.text ?? "",
    formattedAddress: p.formattedAddress ?? "",
    primaryType: p.primaryTypeDisplayName?.text,
    rating: p.rating,
    userRatingCount: p.userRatingCount,
  };
}

function toReview(r: NonNullable<GooglePlace["reviews"]>[number]): PlaceReview {
  return {
    externalId: r.name,
    author: r.authorAttribution?.displayName,
    rating: r.rating,
    text: r.text?.text ?? r.originalText?.text ?? "",
    language: r.text?.languageCode ?? r.originalText?.languageCode,
    postedAt: r.publishTime,
  };
}

function toPhoto(p: NonNullable<GooglePlace["photos"]>[number]): PlacePhoto {
  const attribution = p.authorAttributions?.[0];
  return {
    name: p.name,
    authorName: attribution?.displayName,
    authorUri: attribution?.uri,
    widthPx: p.widthPx,
    heightPx: p.heightPx,
  };
}

function pickAddressComponents(
  components?: GooglePlace["addressComponents"],
): PlaceDetails["addressComponents"] {
  if (!components) return undefined;
  const city = components.find(
    (c) => c.types.includes("locality") || c.types.includes("postal_town"),
  )?.longText;
  const country = components.find((c) => c.types.includes("country"))?.longText;
  return { city, country };
}

export const googlePlaces: PlacesProvider = {
  async search(query: string, bias?: LocationBias) {
    const body: Record<string, unknown> = { textQuery: query };
    if (bias) {
      body.locationBias = {
        circle: {
          center: { latitude: bias.lat, longitude: bias.lng },
          radius: bias.radiusMeters ?? 500,
        },
      };
    }
    const res = await fetch(`${BASE}/places:searchText`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key(),
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.primaryTypeDisplayName,places.rating,places.userRatingCount",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`Places search failed (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as { places?: GooglePlace[] };
    return (data.places ?? []).map(toSummary);
  },

  async details(placeId: string) {
    const res = await fetch(`${BASE}/places/${placeId}`, {
      headers: {
        "X-Goog-Api-Key": key(),
        "X-Goog-FieldMask": [
          "id",
          "displayName",
          "formattedAddress",
          "primaryTypeDisplayName",
          "rating",
          "userRatingCount",
          "internationalPhoneNumber",
          "websiteUri",
          "googleMapsUri",
          "addressComponents",
          "reviews",
          "photos",
        ].join(","),
      },
    });
    if (!res.ok) {
      throw new Error(
        `Places details failed (${res.status}): ${await res.text()}`,
      );
    }
    const p = (await res.json()) as GooglePlace;
    return {
      ...toSummary(p),
      internationalPhoneNumber: p.internationalPhoneNumber,
      websiteUri: p.websiteUri,
      googleMapsUri: p.googleMapsUri,
      addressComponents: pickAddressComponents(p.addressComponents),
      reviews: (p.reviews ?? []).map(toReview),
      photos: (p.photos ?? []).map(toPhoto),
      attribution: "Powered by Google",
    };
  },

  async fetchPhoto(name: string, maxWidthPx: number) {
    // The /media endpoint returns the raw image bytes.
    const res = await fetch(
      `${BASE}/${name}/media?maxWidthPx=${maxWidthPx}`,
      { headers: { "X-Goog-Api-Key": key() } },
    );
    if (!res.ok) {
      throw new Error(`Place photo fetch failed (${res.status}): ${await res.text()}`);
    }
    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    const bytes = await res.arrayBuffer();
    return { bytes, contentType };
  },
};
