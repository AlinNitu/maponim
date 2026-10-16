import Link from "next/link";
import { Sparkles, Lock, ArrowLeft } from "lucide-react";
import { BusinessForm } from "./BusinessForm";
import { PillBadge } from "@/components/ui/PillBadge";
import { IconBadge } from "@/components/ui/IconBadge";
import { requireUser } from "@/lib/auth";
import {
  getCurrentUserTier,
  getTierConfig,
  PAID_PLANS_DISCONTINUED,
} from "@/lib/billing";

export default async function CreateBusinessPage() {
  const { supabase, user } = await requireUser();
  const tier = await getCurrentUserTier(supabase, user.id);
  const cfg = getTierConfig(tier);

  const { count } = await supabase
    .from("businesses")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if ((count ?? 0) >= cfg.sites) {
    const upgradePath = PAID_PLANS_DISCONTINUED
      ? null
      : tier === "free"
        ? "Pro"
        : tier === "pro"
          ? "Agency"
          : null;
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card">
          <IconBadge icon={<Lock size={20} />} tint="peach" size="md" className="mb-4" />
          <h1 className="text-2xl sm:text-3xl font-serif mb-2">
            You've reached your site limit
          </h1>
          <p className="text-[oklch(0.45_0.02_265)] mb-6">
            Your {cfg.label} plan includes {cfg.sites} site
            {cfg.sites === 1 ? "" : "s"} and you're already using all of them.
            {upgradePath
              ? ` Upgrade to ${upgradePath} for more.`
              : PAID_PLANS_DISCONTINUED
                ? " Paid plans are no longer available, so delete an existing site from your dashboard to create a new one."
                : ""}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn btn-outline">
              <ArrowLeft size={16} />
              Back to dashboard
            </Link>
            {upgradePath && (
              <Link href="/pricing" className="btn btn-gradient">
                Upgrade to {upgradePath}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PillBadge tone="outline" icon={<Sparkles size={14} />} uppercase>
        New site
      </PillBadge>
      <h1 className="text-3xl sm:text-4xl font-serif mt-4 mb-2">
        Tell us about your place
      </h1>
      <p className="text-[oklch(0.45_0.02_265)] mb-8">
        Paste your Google Maps link. We'll pull in your details and reviews,
        then build your site in about a minute.
      </p>
      <BusinessForm />
    </div>
  );
}
