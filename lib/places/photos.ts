// Download photos from Google Places, push them to Supabase Storage,
// return the metadata that goes into SiteContent.

import { places } from "./index";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PlacePhoto } from "./types";

const BUCKET = "site-media";
const HERO_WIDTH = 1600;
const GALLERY_WIDTH = 1000;
const MAX_GALLERY = 6;

export interface StoredImage {
  url: string;
  author?: string;
  author_uri?: string;
  alt?: string;
}

export interface StoredPhotoSet {
  hero?: StoredImage;
  gallery: StoredImage[];
  attribution_summary?: string;
}

interface FetchAndStoreArgs {
  businessId: string;
  brandName: string;
  photos: PlacePhoto[];
}

export async function fetchAndStorePhotos({
  businessId,
  brandName,
  photos,
}: FetchAndStoreArgs): Promise<StoredPhotoSet> {
  if (photos.length === 0) return { gallery: [] };

  const admin = createAdminClient();
  // Hero + gallery = up to 1 + MAX_GALLERY photos.
  const candidates = photos.slice(0, 1 + MAX_GALLERY);

  const results = await Promise.all(
    candidates.map(async (photo, index) => {
      const isHero = index === 0;
      const width = isHero ? HERO_WIDTH : GALLERY_WIDTH;
      const role = isHero ? "hero" : `gallery-${index - 1}`;

      try {
        const { bytes, contentType } = await places.fetchPhoto(photo.name, width);
        const extension = contentType.includes("png") ? "png" : "jpg";
        const path = `${businessId}/${role}.${extension}`;

        const { error: uploadError } = await admin.storage
          .from(BUCKET)
          .upload(path, bytes, { contentType, upsert: true });
        if (uploadError) {
          console.error(`Photo upload failed for ${path}:`, uploadError.message);
          return null;
        }

        const { data } = admin.storage.from(BUCKET).getPublicUrl(path);
        return {
          isHero,
          image: {
            url: data.publicUrl,
            author: photo.authorName,
            author_uri: photo.authorUri,
            alt: isHero ? brandName : `${brandName} — photo ${index}`,
          } satisfies StoredImage,
        };
      } catch (err) {
        console.error(
          `Photo fetch failed (${photo.name}):`,
          err instanceof Error ? err.message : err,
        );
        return null;
      }
    }),
  );

  let hero: StoredImage | undefined;
  const gallery: StoredImage[] = [];
  for (const r of results) {
    if (!r) continue;
    if (r.isHero) hero = r.image;
    else gallery.push(r.image);
  }

  return {
    hero,
    gallery,
    attribution_summary: buildAttributionSummary(
      [hero, ...gallery].filter((x): x is StoredImage => Boolean(x)),
    ),
  };
}

function buildAttributionSummary(images: StoredImage[]): string | undefined {
  const names = images
    .map((i) => i.author)
    .filter((n): n is string => Boolean(n));
  const unique = Array.from(new Set(names));
  if (unique.length === 0) return undefined;
  if (unique.length === 1) return `Photo by ${unique[0]} on Google.`;
  if (unique.length === 2)
    return `Photos by ${unique[0]} and ${unique[1]} on Google.`;
  const rest = unique.length - 2;
  return `Photos by ${unique[0]}, ${unique[1]}, and ${rest} other${rest === 1 ? "" : "s"} on Google.`;
}
