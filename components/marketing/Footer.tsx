import { Container } from "@/components/ui/Container";

export function Footer() {
  return (
    <footer className="mt-24 py-10 text-sm text-[oklch(0.50_0.02_265)] relative z-10">
      <Container className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} Maponim</span>
        <span>Place data powered by Google.</span>
      </Container>
    </footer>
  );
}
