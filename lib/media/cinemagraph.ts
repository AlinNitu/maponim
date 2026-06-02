// Tier 2: turn the hero still into a subtle, looping cinemagraph.
//
// Runs as a best-effort background step after a build (see the build route's
// after() call). Any failure is swallowed — the site keeps its static hero.
//
// Grounding: the prompt and negative prompt constrain the model to animate only
// what is already in the photo (ambient motion), never inventing new dishes,
// rooms, people, or text.

import { createAdminClient } from "@/lib/supabase/admin";
import { SiteContentSchema } from "@/lib/ai/schemas";
import { generateImageToVideo } from "./fal";
import { makeBoomerang } from "./boomerang";
import { clampAspectForVideo } from "./image";

// Source-clip length (seconds) fed into the boomerang. The seamless loop is
// ~2x this. Default 2.5 -> ~5s loop (matches the "max 5s" target).
const BOOMERANG_SOURCE_SECONDS = process.env.BOOMERANG_SOURCE_SECONDS
  ? Number(process.env.BOOMERANG_SOURCE_SECONDS)
  : 2.5;

const BUCKET = "site-media";

const CINEMAGRAPH_PROMPT =
  "Cinematic establishing shot brought to life with bold, dynamic motion, like " +
  "a high-end restaurant commercial. The camera moves continuously through the " +
  "space: a strong, smooth dolly push forward with pronounced parallax and " +
  "depth. Everything that can move is alive: foliage and hanging plants sway, " +
  "pendant lights swing gently, steam and smoke drift, drinks and water ripple, " +
  "fabric flutters, light and reflections shimmer, and any people already in " +
  "frame move naturally. Rich, immersive, photorealistic motion throughout the " +
  "entire shot.";

const CINEMAGRAPH_NEGATIVE_PROMPT =
  "static, still, frozen, motionless, no movement, stiff, " +
  "morphing, warping, distortion, melting, deformed objects, bending walls, " +
  "new objects, new people, changed signage or text, flicker artifacts";

export async function generateAndAttachCinemagraph({
  siteId,
  businessId,
  heroImageUrl,
}: {
  siteId: string;
  businessId: string;
  heroImageUrl: string;
}): Promise<void> {
  try {
    const admin = createAdminClient();

    // The model rejects images with extreme aspect ratios. Normalize the hero
    // into a safe range and generate from that (best-effort: fall back to the
    // original URL, e.g. if ffmpeg is unavailable).
    let sourceUrl = heroImageUrl;
    try {
      const srcRes = await fetch(heroImageUrl);
      if (srcRes.ok) {
        const original = new Uint8Array(await srcRes.arrayBuffer());
        const normalized = await clampAspectForVideo(original);
        const srcPath = `${businessId}/cinemagraph-src.jpg`;
        const { error: srcUploadError } = await admin.storage
          .from(BUCKET)
          .upload(srcPath, normalized, {
            contentType: "image/jpeg",
            upsert: true,
          });
        if (!srcUploadError) {
          sourceUrl = admin.storage.from(BUCKET).getPublicUrl(srcPath)
            .data.publicUrl;
        }
      }
    } catch (err) {
      console.error(
        "Cinemagraph source normalize failed, using original:",
        err instanceof Error ? err.message : err,
      );
    }

    const { bytes, contentType } = await generateImageToVideo({
      imageUrl: sourceUrl,
      prompt: CINEMAGRAPH_PROMPT,
      negativePrompt: CINEMAGRAPH_NEGATIVE_PROMPT,
    });

    // Mirror into a seamless loop (best-effort: fall back to the raw clip).
    let videoBytes = bytes;
    let videoContentType = contentType;
    try {
      videoBytes = await makeBoomerang(bytes, {
        sourceSeconds: BOOMERANG_SOURCE_SECONDS,
      });
      videoContentType = "video/mp4";
    } catch (err) {
      console.error(
        "Boomerang step failed, using raw clip:",
        err instanceof Error ? err.message : err,
      );
    }

    const ext = videoContentType.includes("webm") ? "webm" : "mp4";
    const path = `${businessId}/hero-video.${ext}`;

    const { error: uploadError } = await admin.storage
      .from(BUCKET)
      .upload(path, videoBytes, {
        contentType: videoContentType,
        upsert: true,
      });
    if (uploadError) {
      console.error("Cinemagraph upload failed:", uploadError.message);
      return;
    }
    const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(path);

    // Re-read the current content and patch hero.video so we don't clobber any
    // edits the owner made between build and this background step finishing.
    const { data: site } = await admin
      .from("sites")
      .select("content")
      .eq("id", siteId)
      .maybeSingle();
    if (!site) return;

    const parsed = SiteContentSchema.safeParse(site.content);
    if (!parsed.success) return;

    const content = parsed.data;
    // Only attach if the hero photo is still the one we animated; otherwise the
    // video would no longer match the still and we skip rather than mislead.
    if (content.hero.image?.url && content.hero.image.url !== heroImageUrl) {
      return;
    }
    content.hero = {
      ...content.hero,
      video: { url: pub.publicUrl, poster_url: heroImageUrl },
    };

    const { error: updateError } = await admin
      .from("sites")
      .update({ content, updated_at: new Date().toISOString() })
      .eq("id", siteId);
    if (updateError) {
      console.error("Cinemagraph patch failed:", updateError.message);
    }
  } catch (err) {
    console.error(
      "Cinemagraph generation failed:",
      err instanceof Error ? err.message : err,
    );
  }
}
