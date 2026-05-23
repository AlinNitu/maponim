import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { lookupCustomDomain } from "@/lib/domain-lookup";

// Hosts we consider "our app" — for these, run the normal auth/session refresh.
// Anything else is treated as a candidate custom domain and looked up in the DB.
const OUR_HOSTS = new Set<string>([
  "maponim.com",
  "www.maponim.com",
  "localhost",
  "127.0.0.1",
]);

function isOurHost(host: string): boolean {
  const bare = host.split(":")[0].toLowerCase();
  if (OUR_HOSTS.has(bare)) return true;
  // All Vercel preview deployments live under *.vercel.app
  if (bare.endsWith(".vercel.app")) return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";

  // Custom (customer-owned) domain → look up the published site and rewrite to
  // /s/<slug>. The browser address bar still shows the custom domain; Next.js
  // internally serves the public site.
  if (!isOurHost(host)) {
    const slug = await lookupCustomDomain(host);
    if (slug) {
      const url = request.nextUrl.clone();
      url.pathname = `/s/${slug}`;
      return NextResponse.rewrite(url);
    }
    // Custom-looking host with no matching domain row (shouldn't normally
    // happen if Vercel project attachment is in sync with our DB).
    // Fall through to normal handling, which will land on the landing page.
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    // Skip Next.js internals, static files, the public site renderer, and the
    // Stripe webhook (which validates its own auth via signing secret).
    "/((?!_next/static|_next/image|favicon.ico|s/|api/public|api/stripe/webhook|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
