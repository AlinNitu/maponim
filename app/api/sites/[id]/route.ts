import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { SiteContentSchema } from "@/lib/ai/schemas";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase, user } = await requireUser();

  const { data: site } = await supabase
    .from("sites")
    .select("id, business_id")
    .eq("id", id)
    .single();
  if (!site) return new NextResponse("Not found", { status: 404 });

  const { data: biz } = await supabase
    .from("businesses")
    .select("user_id")
    .eq("id", site.business_id)
    .single();
  if (!biz || biz.user_id !== user.id) {
    return new NextResponse("Not found", { status: 404 });
  }

  const body = (await request.json()) as { content?: unknown };
  const parsed = SiteContentSchema.safeParse(body.content);
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  const { error } = await supabase
    .from("sites")
    .update({
      content: parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return serverError("sites:patch", error);
  return new NextResponse(null, { status: 204 });
}
