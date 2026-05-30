import { Sparkles } from "lucide-react";
import { BusinessForm } from "./BusinessForm";
import { PillBadge } from "@/components/ui/PillBadge";
import { requireUser } from "@/lib/auth";

export default async function CreateBusinessPage() {
  await requireUser();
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
