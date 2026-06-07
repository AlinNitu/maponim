import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { serverError } from "@/lib/http";

export const runtime = "nodejs";

const Body = z.object({ status: z.enum(["draft", "published"]) });

export async function POST(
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

  const parsed = Body.safeParse(await request.json());
  if (!parsed.success) {
    return new NextResponse(parsed.error.message, { status: 400 });
  }

  const update: { status: string; published_at: string | null; updated_at: string } = {
    status: parsed.data.status,
    published_at:
      parsed.data.status === "published" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("sites")
    .update(update)
    .eq("id", id)
    .select("id, status")
    .single();

  if (error) return serverError("sites:publish", error);
  return NextResponse.json(data);
}
