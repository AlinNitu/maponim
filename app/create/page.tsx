import { BusinessForm } from "./BusinessForm";
import { requireUser } from "@/lib/auth";

export default async function CreateBusinessPage() {
  await requireUser();
  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-serif mb-2">Tell us about your place</h1>
        <p className="text-[oklch(0.45_0.01_250)] mb-6">
          Paste your Google Maps link. We'll pull in your details and reviews,
          then build your site in about a minute.
        </p>
        <BusinessForm />
      </div>
    </div>
  );
}
