import { Container } from "@/components/ui/Container";
import { Nav } from "@/components/marketing/Nav";
import { Footer } from "@/components/marketing/Footer";

export default function CreateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Nav />
      <main className="py-10 min-h-[60vh]">
        <Container>{children}</Container>
      </main>
      <Footer />
    </>
  );
}
