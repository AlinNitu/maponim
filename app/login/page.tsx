import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <>
      <Nav />
      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-md card">
            <h1 className="text-3xl font-serif mb-2">Sign in to Maponim</h1>
            <p className="text-[oklch(0.45_0.01_250)] mb-6">
              Build a beautiful website for your restaurant in minutes.
              No credit card needed.
            </p>
            <LoginForm />
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
