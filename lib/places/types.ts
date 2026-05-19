// Provider-agnostic Place + Review types.
// Concrete providers (Google Places, Google Business Profile, manual) adapt to these.

export interface PlaceSummary {
  id: string;
  name: string;
  formattedAddress: string;
  primaryType?: string;
  rating?: number;
  userRatingCount?: number;
}

export interface PlaceDetails extends PlaceSummary {
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  addressComponents?: {
    city?: string;
    country?: string;
  };
  reviews?: PlaceReview[];
  photos?: PlacePhoto[];
  attribution: string; // e.g. "Powered by Google"
}

export interface PlacePhoto {
  name: string; // e.g. "places/<placeId>/photos/<photoId>"
  authorName?: string;
  authorUri?: string;
  widthPx?: number;
  heightPx?: number;
}

export interface PlaceReview {
  externalId?: string;
  author?: string;
  rating?: number;
  text: string;
  language?: string;
  postedAt?: string;
}

export interface LocationBias {
  lat: number;
  lng: number;
  radiusMeters?: number; // default 500
}

export interface PlacesProvider {
  search(query: string, bias?: LocationBias): Promise<PlaceSummary[]>;
  details(placeId: string): Promise<PlaceDetails>;
  fetchPhoto(name: string, maxWidthPx: number): Promise<{
    bytes: ArrayBuffer;
    contentType: string;
  }>;
}
