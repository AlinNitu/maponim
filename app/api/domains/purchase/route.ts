// Kicks off a domain purchase. Validates ownership + Pro tier + price, creates
// (or reuses) a Stripe customer, then opens a Checkout session with an ad-hoc
// recurring price. The actual Vercel buy happens in the webhook after Stripe
// confirms payment.

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { getCurrentUserTier, getTierConfig } from "@/lib/billing";
import {
  isValidKeyword,
  normalizeKeyword,
  toRetail,
  SUPPORTED_TLDS,
} from "@/lib/domains";
import { getAvailability, getPriceCents, VercelApiError } from "@/lib/vercel";

export const runtime = "nodejs";
export const maxDuration = 30;

const BodySchema = z.object({
  site_id: z.string().uuid(),
  host: z.string().min(3).max(253),
  expected_price_cents: z.number().int().positive(),
});

export async function POST(request: Request) {
  const { supabase, user } = await requireUser();

  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  // 1) Plan gate — tier must include at least one domain.
  const tier = await getCurrentUserTier(supabase, user.id);
  if (getTierConfig(tier).domains === 0) {
    return new NextResponse("A paid plan is required to purchase a domain", {
      status: 403,
    });
  }

  // 2) Ownership check on the site.
  const { data: site } = await supabase
    .from("sites")
    .select("id, slug, business_id, businesses!inner(user_id, name)")
    .eq("id", parsed.data.site_id)
    .maybeSingle();
  if (!site) return new NextResponse("Site not found", { status: 404 });
  const businesses = site.businesses as
    | { user_id: string; name: string }
    | { user_id: string; name: string }[];
  const biz = Array.isArray(businesses) ? businesses[0] : businesses;
  if (biz?.user_id !== user.id) {
    return new NextResponse("Site not found", { status: 404 });
  }

  // 3) Normalize + validate host shape.
  const host = parsed.data.host.trim().toLowerCase();
  const [label, ...tldParts] = host.split(".");
  const tld = tldParts.join(".");
  if (!label || !tld || !isValidKeyword(normalizeKeyword(label))) {
    return new NextResponse("Invalid domain", { status: 400 });
  }
  if (!SUPPORTED_TLDS.includes(tld as (typeof SUPPORTED_TLDS)[number])) {
    return new NextResponse(`We don't sell .${tld} yet`, { status: 400 });
  }

  // 4) Uniqueness — host must not already be claimed (bypass RLS).
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("domains")
    .select("id")
    .eq("host", host)
    .maybeSingle();
  if (existing) {
    return new NextResponse(
      "That domain is already connected to a Maponim site.",
      { status: 409 },
    );
  }

  // 5) Re-quote against Vercel to guard against pricing drift between search
  //    and purchase. Mismatch beyond a small tolerance → reject.
  let wholesaleCents: number;
  try {
    const { available } = await getAvailability(host);
    if (!available) {
      return new NextResponse(
        "That domain is no longer available. Try another.",
        { status: 410 },
      );
    }
    const price = await getPriceCents(host);
    if (price.premium) {
      return new NextResponse(
        "That domain is premium-priced and not sold through Maponim. Try another.",
        { status: 410 },
      );
    }
    wholesaleCents = price.cents;
  } catch (err) {
    if (err instanceof VercelApiError) {
      return new NextResponse(
        "Couldn't quote that domain — try a different TLD.",
        { status: 400 },
      );
    }
    throw err;
  }
  const retailCents = toRetail(wholesaleCents);
  // Allow small drift (Vercel pricing can change between page load and purchase).
  if (Math.abs(retailCents - parsed.data.expected_price_cents) > 200) {
    return new NextResponse(
      `Price changed since you searched (now $${(retailCents / 100).toFixed(2)}/yr). Refresh and try again.`,
      { status: 409 },
    );
  }

  // 6) Ensure the user has a Stripe customer attached.
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id, email")
    .eq("id", user.id)
    .single();

  let customerId = profile?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe().customers.create({
      email: profile?.email ?? user.email,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
    await supabase
      .from("profiles")
      .update({ stripe_customer_id: customerId })
      .eq("id", user.id);
  }

  // 7) Create the Checkout session with an inline annual price.
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: retailCents,
          recurring: { interval: "year" },
          product_data: {
            name: `${host} — annual registration`,
            description: `Registers ${host} for one year. Renews automatically each year unless cancelled.`,
          },
        },
      },
    ],
    success_url: `${origin}/site/${site.slug}/preview?domain_purchased=${encodeURIComponent(host)}`,
    cancel_url: `${origin}/site/${site.slug}/preview`,
    allow_promotion_codes: true,
    subscription_data: {
      metadata: {
        type: "domain",
        user_id: user.id,
        site_id: site.id,
        host,
        wholesale_cents: String(wholesaleCents),
        retail_cents: String(retailCents),
      },
    },
    metadata: {
      type: "domain",
      user_id: user.id,
      site_id: site.id,
      host,
    },
  });

  if (!session.url) {
    return new NextResponse("Could not create checkout session", {
      status: 500,
    });
  }
  return NextResponse.json({ url: session.url });
}
