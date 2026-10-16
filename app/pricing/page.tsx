import { Sparkles } from "lucide-react";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { Container } from "@/components/ui/Container";
import { PageShell } from "@/components/ui/PageShell";
import { PillBadge } from "@/components/ui/PillBadge";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserTier, PAID_PLANS_DISCONTINUED } from "@/lib/billing";
import { PricingCards } from "./PricingCards";

export default async function PricingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const signedIn = Boolean(user);
  const tier = user ? await getCurrentUserTier(supabase, user.id) : "free";

  return (
    <PageShell decorated>
      <Nav />
      <main className="py-16 min-h-[60vh]">
        <Container>
          <div className="max-w-2xl mx-auto text-center mb-12">
            <div className="flex justify-center mb-5">
              <PillBadge
                tone="outline"
                icon={<Sparkles size={14} />}
                uppercase
              >
                Pricing
              </PillBadge>
            </div>
            <h1 className="text-4xl sm:text-5xl font-serif mb-4">
              Simple, honest pricing
            </h1>
            <p className="text-lg text-[oklch(0.45_0.02_265)]">
              {PAID_PLANS_DISCONTINUED
                ? "The Free plan is all you need — and the only plan still available."
                : "Start free. Upgrade when you're ready to share your site without limits."}
            </p>
          </div>
          <PricingCards signedIn={signedIn} currentTier={tier} />
        </Container>
      </main>
      <Footer />
    </PageShell>
  );
}
