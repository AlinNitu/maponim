// Resolve a Google Maps URL (short or long) into { name, lat, lng }.
// Short URLs (maps.app.goo.gl) are followed via HTTP redirect.
// We deliberately don't try to scrape the Place ID out of the URL data segment —
// it uses FTID ("!1s0x...") format which the v1 Places API doesn't accept.
// Instead we hand the name + coords to a Places Text Search and take the top match.

export interface ResolvedUrl {
  name: string;
  lat?: number;
  lng?: number;
  resolvedUrl: string;
}

const ALLOWED_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "www.google.com",
  "google.com",
  "maps.google.com",
]);

const SHORT_HOSTS = new Set(["maps.app.goo.gl", "goo.gl"]);

export async function resolveGoogleMapsUrl(input: string): Promise<ResolvedUrl> {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (!ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error(
      "Paste a Google Maps link (maps.app.goo.gl or google.com/maps).",
    );
  }

  let finalUrl = url;
  if (SHORT_HOSTS.has(url.hostname)) {
    finalUrl = await followRedirect(url);
  }

  if (finalUrl.pathname.includes("/maps/dir/")) {
    throw new Error(
      "That looks like a directions link, not a place. Paste a place link.",
    );
  }
  if (!finalUrl.pathname.includes("/maps/place/")) {
    throw new Error(
      "We couldn't find a place in that URL. Open your business in Google Maps, tap Share, then paste that link.",
    );
  }

  const placeMatch = finalUrl.pathname.match(/\/maps\/place\/([^/]+)/);
  if (!placeMatch) {
    throw new Error("We couldn't read the place name from that URL.");
  }
  const rawName = placeMatch[1].replace(/\+/g, " ");
  let name: string;
  try {
    name = decodeURIComponent(rawName);
  } catch {
    name = rawName;
  }
  name = name.trim();
  if (!name) {
    throw new Error("We couldn't read the place name from that URL.");
  }

  // Two coord sources in the URL:
  //   @lat,lng — the map camera position (can be offset from the actual place).
  //   !3d<lat>!4d<lng> in the data= segment — the actual place coordinates,
  //     set by Google when generating the link. Prefer this when present.
  const preciseMatch = finalUrl.pathname.match(
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
  );
  const cameraMatch = finalUrl.pathname.match(
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
  );
  const match = preciseMatch ?? cameraMatch;
  const lat = match ? Number(match[1]) : undefined;
  const lng = match ? Number(match[2]) : undefined;

  return {
    name,
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined,
    resolvedUrl: finalUrl.toString(),
  };
}

async function followRedirect(url: URL): Promise<URL> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url.toString(), {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        // curl-style UA gets a clean HTTP 302 to /maps/place/...
        // Desktop-browser UAs are served a JS interstitial with no Location header.
        "User-Agent": "curl/8.0",
        Accept: "text/html,*/*",
      },
    });
    return new URL(res.url);
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("That short link took too long to open. Try again or paste the full URL.");
    }
    throw new Error("Couldn't open that short link. Paste it again or try the full URL.");
  } finally {
    clearTimeout(timeout);
  }
}
