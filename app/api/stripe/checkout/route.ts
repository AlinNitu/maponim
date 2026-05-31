import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { stripe, PRICES } from "@/lib/stripe";

export const runtime = "nodejs";

const BodySchema = z.object({
  plan: z.enum(["monthly", "yearly"]),
  tier: z.enum(["pro", "agency"]).default("pro"),
});

function priceFor(tier: "pro" | "agency", plan: "monthly" | "yearly"): string {
  if (tier === "agency") {
    return plan === "monthly" ? PRICES.agencyMonthly() : PRICES.agencyYearly();
  }
  return plan === "monthly" ? PRICES.proMonthly() : PRICES.proYearly();
}

export async function POST(request: Request) {
  const { supabase, user } = await requireUser();
  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  // Ensure the user has a Stripe customer attached, creating one on first
  // checkout. We store the ID on profiles so webhook events can find the user.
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

  const priceId = priceFor(parsed.data.tier, parsed.data.plan);

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/dashboard?upgraded=1`,
    cancel_url: `${origin}/pricing`,
    allow_promotion_codes: true,
    subscription_data: {
      metadata: { user_id: user.id },
    },
  });

  if (!session.url) {
    return new NextResponse("Could not create checkout session", { status: 500 });
  }
  return NextResponse.json({ url: session.url });
}
