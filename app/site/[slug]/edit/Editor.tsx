"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SiteContent } from "@/lib/ai/schemas";

type Patch = (prev: SiteContent) => SiteContent;

export function Editor({
  siteId,
  slug,
  initial,
}: {
  siteId: string;
  slug: string;
  initial: SiteContent;
}) {
  const router = useRouter();
  const [content, setContent] = useState<SiteContent>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function patch(fn: Patch) {
    setContent(fn);
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/sites/${siteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error(await res.text());
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)]">
      <div className="sticky top-0 z-40 bg-[var(--color-ink)] text-[var(--color-cream)] py-3">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 flex items-center justify-between gap-3 text-sm">
          <div>
            Editing <strong>{content.brand.name}</strong>
            {saved && (
              <span className="ml-3 text-[var(--color-sage)]">Saved.</span>
            )}
            {error && <span className="ml-3 text-red-300">{error}</span>}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/site/${slug}/preview`}
              className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              Preview
            </Link>
            <button
              onClick={save}
              disabled={saving}
              className="rounded-full bg-[var(--color-cream)] text-[var(--color-ink)] px-3 py-1 font-medium hover:opacity-90"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-5 sm:px-8 py-10 space-y-8">
        <Group title="Brand">
          <Text
            label="Name"
            value={content.brand.name}
            onChange={(v) =>
              patch((c) => ({ ...c, brand: { ...c.brand, name: v } }))
            }
          />
          <Text
            label="Tagline (optional)"
            value={content.brand.tagline ?? ""}
            onChange={(v) =>
              patch((c) => ({
                ...c,
                brand: { ...c.brand, tagline: v || undefined },
              }))
            }
          />
        </Group>

        <Group title="Hero">
          <Text
            label="Eyebrow (optional)"
            value={content.hero.eyebrow ?? ""}
            onChange={(v) =>
              patch((c) => ({
                ...c,
                hero: { ...c.hero, eyebrow: v || undefined },
              }))
            }
          />
          <Text
            label="Headline"
            value={content.hero.headline}
            onChange={(v) =>
              patch((c) => ({ ...c, hero: { ...c.hero, headline: v } }))
            }
          />
          <Multi
            label="Subheadline"
            value={content.hero.subheadline}
            onChange={(v) =>
              patch((c) => ({ ...c, hero: { ...c.hero, subheadline: v } }))
            }
          />
          {content.hero.primary_cta && (
            <CTAEditor
              label="Primary CTA"
              value={content.hero.primary_cta}
              onChange={(v) =>
                patch((c) => ({ ...c, hero: { ...c.hero, primary_cta: v } }))
              }
            />
          )}
        </Group>

        <Group title="Why people love us">
          {content.why_love.map((item, i) => (
            <div
              key={i}
              className="rounded-xl border border-[var(--color-line)] p-4 space-y-3 bg-white"
            >
              <Text
                label="Title"
                value={item.title}
                onChange={(v) =>
                  patch((c) => ({
                    ...c,
                    why_love: c.why_love.map((x, idx) =>
                      idx === i ? { ...x, title: v } : x,
                    ),
                  }))
                }
              />
              <Multi
                label="Body"
                value={item.body}
                onChange={(v) =>
                  patch((c) => ({
                    ...c,
                    why_love: c.why_love.map((x, idx) =>
                      idx === i ? { ...x, body: v } : x,
                    ),
                  }))
                }
              />
              <Multi
                label="Source excerpt (optional)"
                value={item.source_excerpt ?? ""}
                onChange={(v) =>
                  patch((c) => ({
                    ...c,
                    why_love: c.why_love.map((x, idx) =>
                      idx === i ? { ...x, source_excerpt: v || undefined } : x,
                    ),
                  }))
                }
              />
              <button
                type="button"
                onClick={() =>
                  patch((c) => ({
                    ...c,
                    why_love: c.why_love.filter((_, idx) => idx !== i),
                  }))
                }
                className="text-sm text-[oklch(0.5_0.01_250)] hover:text-red-700"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              patch((c) => ({
                ...c,
                why_love: [...c.why_love, { title: "", body: "" }],
              }))
            }
            className="btn btn-ghost"
          >
            + Add reason
          </button>
        </Group>

        <Group title="Atmosphere">
          <Text
            label="Labels (comma separated)"
            value={content.atmosphere.labels.join(", ")}
            onChange={(v) =>
              patch((c) => ({
                ...c,
                atmosphere: {
                  ...c.atmosphere,
                  labels: v
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                },
              }))
            }
          />
          <Multi
            label="Copy"
            value={content.atmosphere.copy}
            onChange={(v) =>
              patch((c) => ({
                ...c,
                atmosphere: { ...c.atmosphere, copy: v },
              }))
            }
          />
        </Group>

        <Group title="Testimonials">
          {content.testimonials.map((t, i) => (
            <div
              key={i}
              className="rounded-xl border border-[var(--color-line)] p-4 space-y-3 bg-white"
            >
              <Multi
                label="Quote"
                value={t.text}
                onChange={(v) =>
                  patch((c) => ({
                    ...c,
                    testimonials: c.testimonials.map((x, idx) =>
                      idx === i ? { ...x, text: v } : x,
                    ),
                  }))
                }
              />
              <Text
                label="Author (optional)"
                value={t.author ?? ""}
                onChange={(v) =>
                  patch((c) => ({
                    ...c,
                    testimonials: c.testimonials.map((x, idx) =>
                      idx === i ? { ...x, author: v || undefined } : x,
                    ),
                  }))
                }
              />
              <button
                type="button"
                onClick={() =>
                  patch((c) => ({
                    ...c,
                    testimonials: c.testimonials.filter((_, idx) => idx !== i),
                  }))
                }
                className="text-sm text-[oklch(0.5_0.01_250)] hover:text-red-700"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              patch((c) => ({
                ...c,
                testimonials: [...c.testimonials, { text: "" }],
              }))
            }
            className="btn btn-ghost"
          >
            + Add testimonial
          </button>
        </Group>

        <Group title="Final CTA">
          <Text
            label="Headline"
            value={content.final_cta.headline}
            onChange={(v) =>
              patch((c) => ({
                ...c,
                final_cta: { ...c.final_cta, headline: v },
              }))
            }
          />
          <Multi
            label="Body (optional)"
            value={content.final_cta.body ?? ""}
            onChange={(v) =>
              patch((c) => ({
                ...c,
                final_cta: { ...c.final_cta, body: v || undefined },
              }))
            }
          />
          <CTAEditor
            label="Button"
            value={content.final_cta.cta}
            onChange={(v) =>
              patch((c) => ({
                ...c,
                final_cta: { ...c.final_cta, cta: v },
              }))
            }
          />
        </Group>
      </div>
    </div>
  );
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-serif">{title}</h2>
      {children}
    </section>
  );
}

function Text({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="field"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Multi({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <textarea
        className="field min-h-[80px]"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function CTAEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: NonNullable<SiteContent["hero"]["primary_cta"]>;
  onChange: (v: NonNullable<SiteContent["hero"]["primary_cta"]>) => void;
}) {
  return (
    <div className="rounded-xl border border-[var(--color-line)] p-4 space-y-3 bg-white">
      <p className="text-sm font-medium text-[oklch(0.3_0.01_250)]">{label}</p>
      <Text
        label="Button label"
        value={value.label}
        onChange={(v) => onChange({ ...value, label: v })}
      />
      <Text
        label="Link (URL or tel:)"
        value={value.href}
        onChange={(v) => onChange({ ...value, href: v })}
      />
      <div>
        <label className="label">Kind</label>
        <select
          className="field"
          value={value.kind}
          onChange={(e) =>
            onChange({ ...value, kind: e.target.value as typeof value.kind })
          }
        >
          <option value="reserve">Reserve</option>
          <option value="call">Call</option>
          <option value="directions">Directions</option>
          <option value="order">Order</option>
          <option value="menu">Menu</option>
          <option value="website">Website</option>
          <option value="custom">Custom</option>
        </select>
      </div>
    </div>
  );
}
