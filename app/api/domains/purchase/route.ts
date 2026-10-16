// Kicks off a domain purchase. Validates ownership + Pro tier + price, creates
// (or reuses) a Stripe customer, then opens a Checkout session with an ad-hoc
// recurring price. The actual Vercel buy happens in the webhook after Stripe
// confirms payment.

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import {
  getCurrentUserTier,
  getTierConfig,
  PAID_PLANS_DISCONTINUED,
  DISCONTINUED_API_MESSAGE,
} from "@/lib/billing";
import {
  isValidKeyword,
  normalizeKeyword,
  toRetail,
  SUPPORTED_TLDS,
} from "@/lib/domains";
import { getAvailability, getPriceCents, VercelApiError } from "@/lib/vercel";

export const runtime = "nodejs";
export const maxDuration = 30;

// E.164 phone format: + then 7-15 digits.
const E164 = /^\+[1-9]\d{6,14}$/;

const ContactSchema = z.object({
  firstName: z.string().min(1).max(60),
  lastName: z.string().min(1).max(60),
  email: z.string().email().max(120),
  phone: z
    .string()
    .transform((v) => v.replace(/\s+/g, ""))
    .refine((v) => E164.test(v), {
      message: "Phone must be in E.164 format (e.g. +15551234567)",
    }),
  address1: z.string().min(1).max(120),
  address2: z.string().max(120).optional().default(""),
  city: z.string().min(1).max(60),
  state: z.string().min(1).max(60),
  zip: z.string().min(1).max(20),
  country: z
    .string()
    .length(2)
    .regex(/^[A-Z]{2}$/, "Country must be a 2-letter ISO code"),
});

const BodySchema = z.object({
  site_id: z.string().uuid(),
  host: z.string().min(3).max(253),
  expected_price_cents: z.number().int().positive(),
  contact: ContactSchema,
});

export async function POST(request: Request) {
  if (PAID_PLANS_DISCONTINUED) {
    return new NextResponse(DISCONTINUED_API_MESSAGE, { status: 410 });
  }
  const { supabase, user } = await requireUser();

  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  // 1) Plan gate — tier must include at least one domain.
  const tier = await getCurrentUserTier(supabase, user.id);
  const cfg = getTierConfig(tier);
  if (cfg.domains === 0) {
    return new NextResponse("A paid plan is required to purchase a domain", {
      status: 403,
    });
  }

  // 1b) Quota check — count user's active+provisioning domains across all
  // their sites. RLS scopes this to rows the user owns. Errored domains
  // (refunded purchases) and disconnected ones (deleted rows) don't count.
  const { count: activeCount, error: countErr } = await supabase
    .from("domains")
    .select("id, sites!inner(businesses!inner(user_id))", {
      count: "exact",
      head: true,
    })
    .eq("sites.businesses.user_id", user.id)
    .in("status", ["active", "provisioning"]);
  if (countErr) {
    return serverError("domains:quota-check", countErr, "Could not check domain quota.");
  }
  if ((activeCount ?? 0) >= cfg.domains) {
    const upgradePath = tier === "pro" ? "Agency" : null;
    const upgradeHint = upgradePath
      ? ` Upgrade to ${upgradePath} for ${getTierConfig("agency").domains}.`
      : "";
    return new NextResponse(
      `You're using ${activeCount} of ${cfg.domains} custom domain${cfg.domains === 1 ? "" : "s"} on ${cfg.label}. Disconnect an existing one${upgradeHint ? " or" : ""}${upgradeHint}`,
      { status: 403 },
    );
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

  // Split contact into individual metadata keys. Stripe caps each value at
  // 500 chars and limits 50 keys per metadata object — both comfortable for
  // a 10-field WHOIS contact.
  const c = parsed.data.contact;
  const contactMetadata = {
    contact_firstName: c.firstName,
    contact_lastName: c.lastName,
    contact_email: c.email,
    contact_phone: c.phone,
    contact_address1: c.address1,
    contact_address2: c.address2 ?? "",
    contact_city: c.city,
    contact_state: c.state,
    contact_zip: c.zip,
    contact_country: c.country,
  };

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
      wholesale_cents: String(wholesaleCents),
      retail_cents: String(retailCents),
      ...contactMetadata,
    },
  });

  if (!session.url) {
    return new NextResponse("Could not create checkout session", {
      status: 500,
    });
  }
  return NextResponse.json({ url: session.url });
}
