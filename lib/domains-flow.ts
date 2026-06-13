// Domain provisioning flow helpers. The "buy" call to Vercel is async — it
// returns an orderId, and the actual registration takes seconds to minutes.
// We have two callers that need to advance a `provisioning` row to its next
// state by polling Vercel's order endpoint:
//   1. The webhook handler — runs a short sync poll loop right after taking
//      payment so the user often sees `active` by the time their browser
//      reaches the success URL.
//   2. The GET /api/domains endpoint — called whenever the frontend polls
//      (every ~2s on the provisioning view); advances any still-pending
//      orders opportunistically.
//
// Both share `advanceProvisioningOrder`, which is idempotent: calling it on
// a row that's already `active` or `error` is a no-op.

import type { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import {
  addDomainToProject,
  getOrderStatus,
  setupVercelRoutingDns,
  VercelApiError,
} from "@/lib/vercel";

export interface ProvisioningRow {
  id: string;
  host: string;
  status: string; // 'provisioning' | 'active' | 'error'
  vercel_order_id: string | null;
  stripe_subscription_id: string | null;
}

/**
 * Look at the Vercel order and advance the row's state if the order has
 * landed. Safe to call on a row that's already complete (early return).
 *
 * - completed → attach to project, set status=active, set expires_at
 * - failed    → refund the Stripe sub, set status=error
 * - pending   → no-op (row stays provisioning, caller polls again later)
 */
export async function advanceProvisioningOrder(
  admin: ReturnType<typeof createAdminClient>,
  row: ProvisioningRow,
): Promise<{ status: "active" | "error" | "provisioning"; changed: boolean }> {
  if (row.status !== "provisioning" || !row.vercel_order_id) {
    return {
      status: (row.status as "active" | "error") ?? "provisioning",
      changed: false,
    };
  }

  let order;
  try {
    order = await getOrderStatus(row.vercel_order_id);
  } catch (err) {
    console.error(
      `[domains-flow] getOrderStatus failed for ${row.host} (order=${row.vercel_order_id}):`,
      err instanceof Error ? err.message : err,
    );
    return { status: "provisioning", changed: false };
  }

  if (order.status === "completed") {
    // Domain registered. Two more things have to happen before we mark
    // active: (1) attach the domain to our Vercel project so it serves
    // traffic, (2) create the Vercel-routing DNS records (apex A +
    // www CNAME) so the domain actually resolves. Both are idempotent
    // wrappers — already-attached / already-existing records succeed.
    // Either step failing leaves the row in provisioning so the next
    // GET /api/domains poll retries.
    try {
      await addDomainToProject(row.host);
    } catch (err) {
      if (!isAlreadyAttachedError(err)) {
        console.error(
          `[domains-flow] addDomainToProject failed for ${row.host}:`,
          err instanceof Error ? err.message : err,
        );
        return { status: "provisioning", changed: false };
      }
      // Already attached from a previous attempt — fine, continue.
    }

    try {
      await setupVercelRoutingDns(row.host);
    } catch (err) {
      console.error(
        `[domains-flow] setupVercelRoutingDns failed for ${row.host}:`,
        err instanceof Error ? err.message : err,
      );
      return { status: "provisioning", changed: false };
    }

    const expiresIso = order.domain?.expiresAt
      ? new Date(order.domain.expiresAt).toISOString()
      : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

    const { error } = await admin
      .from("domains")
      .update({
        status: "active",
        expires_at: expiresIso,
      })
      .eq("id", row.id);
    if (error) {
      console.error(
        `[domains-flow] UPDATE → active failed for ${row.host}: ${error.message}`,
      );
      return { status: "provisioning", changed: false };
    }
    return { status: "active", changed: true };
  }

  if (order.status === "failed") {
    // Registration was rejected by Vercel/registrar. Refund + mark error.
    await refundDomainSubscription(row.stripe_subscription_id).catch((err) => {
      console.error(
        `[domains-flow] refund failed for ${row.host} sub ${row.stripe_subscription_id}:`,
        err instanceof Error ? err.message : err,
      );
    });

    const errorMsg =
      order.error?.message ??
      "Domain registration was rejected by the registrar. Your payment has been refunded.";
    const { error } = await admin
      .from("domains")
      .update({
        status: "error",
        error: errorMsg,
      })
      .eq("id", row.id);
    if (error) {
      console.error(
        `[domains-flow] UPDATE → error failed for ${row.host}: ${error.message}`,
      );
    }
    return { status: "error", changed: true };
  }

  // Still pending — caller will poll again.
  return { status: "provisioning", changed: false };
}

/**
 * Cancel + refund the Stripe subscription backing a failed domain purchase.
 * Best effort: logs and continues on failure (manual cleanup may be needed).
 */
export async function refundDomainSubscription(
  subscriptionId: string | null,
): Promise<void> {
  if (!subscriptionId) return;
  try {
    await stripe().subscriptions.cancel(subscriptionId);
    const sub = await stripe().subscriptions.retrieve(subscriptionId, {
      expand: ["latest_invoice"],
    });
    const inv = sub.latest_invoice;
    if (inv && typeof inv === "object" && "payment_intent" in inv) {
      const pi = (inv as { payment_intent?: string | { id: string } | null })
        .payment_intent;
      if (pi) {
        const pid = typeof pi === "string" ? pi : pi.id;
        await stripe().refunds.create({ payment_intent: pid });
      }
    }
  } catch (err) {
    console.error(
      `[domains-flow] refundDomainSubscription failed for ${subscriptionId}:`,
      err instanceof Error ? err.message : err,
    );
  }
}

/** Re-throw friendly errors for unknown Vercel API issues. */
export function describeBuyError(err: unknown): string {
  if (err instanceof VercelApiError) {
    return `Vercel rejected the purchase: ${err.message}`;
  }
  return err instanceof Error ? err.message : String(err);
}

/**
 * True if the Vercel error means the domain is already attached to a
 * project — we treat that as success so the provisioning advance is
 * idempotent across retries.
 */
function isAlreadyAttachedError(err: unknown): boolean {
  if (!(err instanceof VercelApiError)) return false;
  if (err.status === 409) return true;
  const code = err.code;
  if (
    code === "domain_already_in_use" ||
    code === "conflict" ||
    code === "already_exists"
  ) {
    return true;
  }
  return false;
}
