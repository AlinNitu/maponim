// Delete a business and everything attached to it. FK cascades on
// businesses → sites → reviews → analyses → domains take care of the
// row deletion; this handler only needs to (1) verify ownership, (2)
// block when a domain is still active so we don't orphan a Stripe sub
// + Vercel registration, and (3) clean up the storage folder for
// photos (no FK to cascade those).

import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const STORAGE_BUCKET = "site-media";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase, user } = await requireUser();

  // Ownership check.
  const { data: biz } = await supabase
    .from("businesses")
    .select("id, user_id, name")
    .eq("id", id)
    .single();
  if (!biz || biz.user_id !== user.id) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Block if an active/provisioning custom domain is still attached. Domains
  // are linked via sites, so we filter through the site for this business.
  const { data: activeDomain } = await supabase
    .from("domains")
    .select("id, host, status, sites!inner(business_id)")
    .eq("sites.business_id", id)
    .in("status", ["active", "provisioning"])
    .maybeSingle();
  if (activeDomain) {
    return new NextResponse(
      `Please disconnect the custom domain (${activeDomain.host}) before deleting this site.`,
      { status: 409 },
    );
  }

  const admin = createAdminClient();

  // Remove all photos under businesses/<id>/. List + remove in one round trip.
  try {
    const { data: files } = await admin.storage
      .from(STORAGE_BUCKET)
      .list(id);
    if (files && files.length > 0) {
      const paths = files.map((f) => `${id}/${f.name}`);
      await admin.storage.from(STORAGE_BUCKET).remove(paths);
    }
  } catch (err) {
    // Storage cleanup is best-effort — if it fails we still want to delete
    // the row so the user isn't stuck. Log and continue.
    console.error(
      `[delete business ${id}] storage cleanup failed:`,
      err instanceof Error ? err.message : err,
    );
  }

  // Cascade-delete the row. FKs on reviews/analyses/sites/domains take care
  // of the rest.
  const { error } = await supabase.from("businesses").delete().eq("id", id);
  if (error) {
    return serverError("businesses:delete", error, "Could not delete site. Please try again.");
  }

  return new NextResponse(null, { status: 204 });
}
