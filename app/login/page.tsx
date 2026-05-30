import { Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { PageShell } from "@/components/ui/PageShell";
import { PillBadge } from "@/components/ui/PillBadge";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <PageShell decorated>
      <Nav />
      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-md card !p-8">
            <div className="mb-5">
              <PillBadge
                tone="outline"
                icon={<Sparkles size={14} />}
                uppercase
              >
                Welcome
              </PillBadge>
            </div>
            <h1 className="text-3xl font-serif mb-2">Sign in to Maponim</h1>
            <p className="text-[oklch(0.45_0.02_265)] mb-6">
              Build a beautiful website for your restaurant in minutes. No
              credit card needed.
            </p>
            <LoginForm />
          </div>
        </Container>
      </main>
      <Footer />
    </PageShell>
  );
}
