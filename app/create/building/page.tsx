import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Building } from "./Building";

export default async function BuildingPage({
  searchParams,
}: {
  searchParams: Promise<{ business?: string }>;
}) {
  const { business } = await searchParams;
  if (!business) redirect("/create");

  const { supabase, user } = await requireUser();
  const { data: biz } = await supabase
    .from("businesses")
    .select("id, name, user_id")
    .eq("id", business)
    .single();
  if (!biz || biz.user_id !== user.id) redirect("/create");

  return <Building businessId={biz.id} brandName={biz.name} />;
}
