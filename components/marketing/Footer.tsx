import { Container } from "@/components/ui/Container";

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-line)]/60 mt-24 py-10 text-sm text-[oklch(0.45_0.01_250)]">
      <Container className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} Maponim</span>
        <span>Place data powered by Google.</span>
      </Container>
    </footer>
  );
}
