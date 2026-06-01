// Minimal "markdown-lite" renderer for legal-page bodies. Supports just the
// three patterns our content uses:
//   - Paragraphs separated by blank lines (\n\n)
//   - Lines beginning with "### " → sub-heading (h3)
//   - Consecutive lines beginning with "- " → bullet list (ul)
// Everything else is rendered as a paragraph. Inline formatting (bold,
// italic, links) is intentionally not supported — legal copy stays plain.

import { cn } from "@/lib/utils";

type Block =
  | { kind: "h3"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] };

function parse(body: string): Block[] {
  const blocks: Block[] = [];
  const chunks = body.split(/\n{2,}/);
  for (const raw of chunks) {
    const chunk = raw.trim();
    if (!chunk) continue;

    if (chunk.startsWith("### ")) {
      blocks.push({ kind: "h3", text: chunk.slice(4).trim() });
      continue;
    }

    const lines = chunk.split("\n");
    if (lines.every((l) => l.trim().startsWith("- "))) {
      blocks.push({
        kind: "ul",
        items: lines.map((l) => l.trim().slice(2)),
      });
      continue;
    }

    blocks.push({ kind: "p", text: chunk });
  }
  return blocks;
}

export function LegalBody({
  body,
  className,
}: {
  body: string;
  className?: string;
}) {
  const blocks = parse(body);
  return (
    <div className={cn("space-y-4 text-[oklch(0.30_0.02_265)]", className)}>
      {blocks.map((b, i) => {
        if (b.kind === "h3") {
          return (
            <h3
              key={i}
              className="font-serif text-xl text-[var(--color-ink)] mt-6"
            >
              {b.text}
            </h3>
          );
        }
        if (b.kind === "ul") {
          return (
            <ul key={i} className="list-disc pl-5 space-y-2 marker:text-[var(--color-ember)]">
              {b.items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="leading-relaxed">
            {b.text}
          </p>
        );
      })}
    </div>
  );
}
