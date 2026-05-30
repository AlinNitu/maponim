"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  Save,
  Store,
  Star,
  Heart,
  Sparkles,
  Quote,
  Send,
  Check,
  Plus,
  Trash2,
  Link2,
} from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import type { SiteContent } from "@/lib/ai/schemas";

type Patch = (prev: SiteContent) => SiteContent;

type SectionId =
  | "brand"
  | "hero"
  | "why_love"
  | "atmosphere"
  | "testimonials"
  | "final_cta";

interface SectionMeta {
  id: SectionId;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  tint: "teal" | "violet" | "mint" | "peach" | "rose" | "ink";
}

const SECTIONS: SectionMeta[] = [
  {
    id: "brand",
    title: "Brand",
    subtitle: "Name, tagline and basic info",
    icon: <Store size={18} />,
    tint: "teal",
  },
  {
    id: "hero",
    title: "Hero",
    subtitle: "Headline, description and CTA",
    icon: <Star size={18} />,
    tint: "violet",
  },
  {
    id: "why_love",
    title: "Why people love us",
    subtitle: "Reviews and highlights",
    icon: <Heart size={18} />,
    tint: "rose",
  },
  {
    id: "atmosphere",
    title: "Atmosphere",
    subtitle: "Vibe and feel of your place",
    icon: <Sparkles size={18} />,
    tint: "mint",
  },
  {
    id: "testimonials",
    title: "Testimonials",
    subtitle: "Customer quotes",
    icon: <Quote size={18} />,
    tint: "peach",
  },
  {
    id: "final_cta",
    title: "Final CTA",
    subtitle: "Closing call-to-action",
    icon: <Send size={18} />,
    tint: "ink",
  },
];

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
  const [active, setActive] = useState<SectionId>("brand");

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
    <>
      {/* Editor top bar */}
      <div className="border-b border-[var(--color-line)] bg-white/60 backdrop-blur sticky top-16 z-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 h-14 flex items-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-[oklch(0.45_0.02_265)] hover:text-[var(--color-ink)]"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
          <div className="hidden sm:flex flex-1 justify-center items-center gap-2 text-sm">
            <span className="text-[oklch(0.50_0.02_265)]">Editing</span>
            <span className="font-medium truncate max-w-xs">
              {content.brand.name}
            </span>
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs text-[oklch(0.40_0.10_165)]">
                <Check size={14} />
                Saved
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            {error && (
              <span className="text-xs text-red-700 hidden md:inline">
                {error}
              </span>
            )}
            <Link
              href={`/site/${slug}/preview`}
              className="btn btn-outline"
            >
              <Eye size={16} />
              <span className="hidden sm:inline">Preview</span>
            </Link>
            <button
              onClick={save}
              disabled={saving}
              className="btn btn-gradient"
            >
              <Save size={16} />
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>

      <main className="py-8">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-[280px_1fr] gap-6">
          {/* Sidebar */}
          <aside className="lg:sticky lg:top-32 self-start">
            <nav className="card !p-2 space-y-1">
              {SECTIONS.map((s) => {
                const isActive = active === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActive(s.id)}
                    className={
                      isActive
                        ? "w-full flex items-center gap-3 p-3 rounded-xl bg-[var(--tint-teal)] text-left"
                        : "w-full flex items-center gap-3 p-3 rounded-xl hover:bg-[oklch(0.96_0.012_280)] text-left"
                    }
                  >
                    <IconBadge
                      icon={s.icon}
                      tint={isActive ? s.tint : "ink"}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div
                        className={
                          isActive
                            ? "text-sm font-medium text-[var(--color-ember)]"
                            : "text-sm font-medium text-[var(--color-ink)]"
                        }
                      >
                        {s.title}
                      </div>
                      <div className="text-xs text-[oklch(0.50_0.02_265)] truncate">
                        {s.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Content */}
          <div className="space-y-6">
            {active === "brand" && (
              <SectionCard meta={SECTIONS[0]} hint="Tell us the basics about your business">
                <div className="grid sm:grid-cols-2 gap-4">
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
                </div>
              </SectionCard>
            )}

            {active === "hero" && (
              <SectionCard meta={SECTIONS[1]} hint="Create a strong first impression">
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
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
                        patch((c) => ({
                          ...c,
                          hero: { ...c.hero, headline: v },
                        }))
                      }
                    />
                  </div>
                  <Multi
                    label="Subheadline"
                    value={content.hero.subheadline}
                    onChange={(v) =>
                      patch((c) => ({
                        ...c,
                        hero: { ...c.hero, subheadline: v },
                      }))
                    }
                  />
                  {content.hero.primary_cta && (
                    <CTAEditor
                      label="Primary CTA"
                      hint="Add a main call-to-action for your visitors"
                      value={content.hero.primary_cta}
                      onChange={(v) =>
                        patch((c) => ({
                          ...c,
                          hero: { ...c.hero, primary_cta: v },
                        }))
                      }
                    />
                  )}
                </div>
              </SectionCard>
            )}

            {active === "why_love" && (
              <SectionCard meta={SECTIONS[2]} hint="Show off what your customers are saying">
                <div className="space-y-4">
                  {content.why_love.map((item, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-[var(--color-line)] p-4 space-y-3 bg-[oklch(0.98_0.012_280)]"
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
                              idx === i
                                ? { ...x, source_excerpt: v || undefined }
                                : x,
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
                        className="inline-flex items-center gap-1.5 text-xs text-[oklch(0.50_0.02_265)] hover:text-red-700"
                      >
                        <Trash2 size={14} />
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
                    className="btn btn-outline"
                  >
                    <Plus size={16} />
                    Add reason
                  </button>
                </div>
              </SectionCard>
            )}

            {active === "atmosphere" && (
              <SectionCard meta={SECTIONS[3]} hint="How the place feels to walk into">
                <div className="space-y-4">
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
                </div>
              </SectionCard>
            )}

            {active === "testimonials" && (
              <SectionCard meta={SECTIONS[4]} hint="Short quotes from real customers">
                <div className="space-y-4">
                  {content.testimonials.map((t, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-[var(--color-line)] p-4 space-y-3 bg-[oklch(0.98_0.012_280)]"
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
                            testimonials: c.testimonials.filter(
                              (_, idx) => idx !== i,
                            ),
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs text-[oklch(0.50_0.02_265)] hover:text-red-700"
                      >
                        <Trash2 size={14} />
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
                    className="btn btn-outline"
                  >
                    <Plus size={16} />
                    Add testimonial
                  </button>
                </div>
              </SectionCard>
            )}

            {active === "final_cta" && (
              <SectionCard meta={SECTIONS[5]} hint="The closing nudge before they leave">
                <div className="space-y-4">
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
                    hint="The action you want visitors to take"
                    value={content.final_cta.cta}
                    onChange={(v) =>
                      patch((c) => ({
                        ...c,
                        final_cta: { ...c.final_cta, cta: v },
                      }))
                    }
                  />
                </div>
              </SectionCard>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

function SectionCard({
  meta,
  hint,
  children,
}: {
  meta: SectionMeta;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card">
      <div className="flex items-start gap-3 mb-6">
        <IconBadge icon={meta.icon} tint={meta.tint} size="md" />
        <div>
          <h2 className="text-xl">{meta.title}</h2>
          <p className="text-sm text-[oklch(0.50_0.02_265)]">{hint}</p>
        </div>
      </div>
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
        className="field min-h-[88px]"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function CTAEditor({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: NonNullable<SiteContent["hero"]["primary_cta"]>;
  onChange: (v: NonNullable<SiteContent["hero"]["primary_cta"]>) => void;
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-line)] p-4 space-y-4 bg-[oklch(0.98_0.012_280)]">
      <div className="flex items-start gap-2.5">
        <IconBadge icon={<Link2 size={16} />} tint="teal" size="sm" />
        <div>
          <p className="text-sm font-medium">{label}</p>
          <p className="text-xs text-[oklch(0.50_0.02_265)]">{hint}</p>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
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
      </div>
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
