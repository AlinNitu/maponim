"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Search,
  Check,
  Store,
  Share2,
  ArrowRight,
  Languages,
  Palette,
} from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import {
  smartDefaultLanguage,
  SUPPORTED_LANGUAGES,
  LANGUAGE_LABELS,
  type Language,
} from "@/lib/i18n";
import { SUPPORTED_THEMES, THEMES, type Theme } from "@/lib/themes";
import {
  ARCHETYPES,
  ARCHETYPE_IDS,
  resolveArchetype,
  type Archetype,
} from "@/lib/business/taxonomy";
import type { PlaceDetails } from "@/lib/places/types";

interface FormState {
  name: string;
  category: string;
  archetype: Archetype;
  city: string;
  country: string;
  phone: string;
  address: string;
  website: string;
  google_place_id?: string;
  google_maps_uri?: string;
  reservation_link?: string;
  order_link?: string;
  facebook?: string;
  instagram?: string;
  tiktok?: string;
  rating?: number;
  user_rating_count?: number;
  language: Language;
  theme: Theme;
}

const EMPTY: FormState = {
  name: "",
  category: "",
  archetype: "generic",
  city: "",
  country: "",
  phone: "",
  address: "",
  website: "",
  language: "en",
  theme: "teal",
};

export function BusinessForm() {
  const router = useRouter();

  const [url, setUrl] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY);
  const [importedReviews, setImportedReviews] = useState<string[]>([]);
  const [formVisible, setFormVisible] = useState(false);
  const [resolved, setResolved] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setResolving(true);
    setResolveError(null);
    try {
      const res = await fetch("/api/places/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) throw new Error(await res.text());
      const place = (await res.json()) as PlaceDetails;
      const country = place.addressComponents?.country ?? "";
      setForm({
        ...EMPTY,
        name: place.name,
        category: place.primaryType ?? "",
        archetype: resolveArchetype({
          placesTypes: place.primaryType ? [place.primaryType] : null,
          category: place.primaryType ?? "",
        }),
        city: place.addressComponents?.city ?? "",
        country,
        phone: place.internationalPhoneNumber ?? "",
        address: place.formattedAddress,
        website: place.websiteUri ?? "",
        google_place_id: place.id,
        google_maps_uri: place.googleMapsUri,
        rating: place.rating,
        user_rating_count: place.userRatingCount,
        language: smartDefaultLanguage(country),
      });
      setImportedReviews(
        (place.reviews ?? []).map((r) => r.text).filter(Boolean),
      );
      setResolved(true);
      setFormVisible(true);
    } catch (err) {
      setResolveError(
        err instanceof Error ? err.message : "Couldn't resolve link",
      );
    } finally {
      setResolving(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setSubmitError("Business name is required");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, importedReviews }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { id } = (await res.json()) as { id: string };
      router.push(`/create/building?business=${id}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Save failed");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Lookup card */}
      <div className="card">
        <div className="flex items-start gap-3 mb-4">
          <IconBadge icon={<MapPin size={18} />} tint="teal" size="md" />
          <div>
            <h2 className="text-lg font-medium">Paste your Google Maps link</h2>
            <p className="text-sm text-[oklch(0.45_0.02_265)]">
              Open your business in Google Maps, tap <strong>Share</strong>,
              and paste the link below. We'll grab the name, address, phone,
              and recent reviews automatically.
            </p>
          </div>
        </div>
        <form onSubmit={onLookup} className="flex gap-2">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[oklch(0.50_0.02_265)] pointer-events-none"
            />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://maps.app.goo.gl/…"
              className="field !pl-9"
              inputMode="url"
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            disabled={resolving || !url.trim()}
            className="btn btn-gradient whitespace-nowrap"
          >
            <Share2 size={16} />
            {resolving ? "Looking up…" : "Look up"}
          </button>
        </form>
        {resolveError && (
          <p className="text-sm text-red-700 mt-3">{resolveError}</p>
        )}
        {resolved && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[var(--tint-mint)] p-3">
            <span
              className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/70 text-[oklch(0.40_0.10_165)]"
              aria-hidden
            >
              <Check size={12} strokeWidth={3} />
            </span>
            <p className="text-sm text-[oklch(0.30_0.10_165)]">
              Found <strong>{form.name}</strong>. Review the details below and
              edit anything that's off.
              {/* {importedReviews.length > 0 && (
                <>
                  {" "}Imported a few recent review
                  {importedReviews.length === 1 ? "" : "s"} from Google.
                </>
              )} */}
            </p>
          </div>
        )}
      </div>

      {formVisible && (
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="card">
            <div className="flex items-start gap-3 mb-5">
              <IconBadge icon={<Store size={18} />} tint="violet" size="md" />
              <div>
                <h2 className="text-lg font-medium">Business details</h2>
                <p className="text-sm text-[oklch(0.45_0.02_265)]">
                  Edit anything we got wrong.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Business name *</label>
                <input
                  className="field"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="The Black Sheep"
                  required
                />
              </div>
              <div>
                <label className="label">Business type</label>
                <select
                  className="field"
                  value={form.archetype}
                  onChange={(e) =>
                    update("archetype", e.target.value as Archetype)
                  }
                >
                  {ARCHETYPE_IDS.map((id) => (
                    <option key={id} value={id}>
                      {ARCHETYPES[id].label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-[oklch(0.50_0.02_265)]">
                  Tailors your site's sections and buttons. We detect this from
                  Google, change it if it's off.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Category</label>
                  <input
                    className="field"
                    value={form.category}
                    onChange={(e) => update("category", e.target.value)}
                    placeholder="Salon, Gym, Café, Shop…"
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    className="field"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    placeholder="+1 …"
                  />
                </div>
                <div>
                  <label className="label">City</label>
                  <input
                    className="field"
                    value={form.city}
                    onChange={(e) => update("city", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Country</label>
                  <input
                    className="field"
                    value={form.country}
                    onChange={(e) => update("country", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Address</label>
                  <input
                    className="field"
                    value={form.address}
                    onChange={(e) => update("address", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Reservation link (optional)</label>
                  <input
                    className="field"
                    value={form.reservation_link ?? ""}
                    onChange={(e) =>
                      update("reservation_link", e.target.value)
                    }
                    placeholder="https://"
                  />
                </div>
                <div>
                  <label className="label">Online order link (optional)</label>
                  <input
                    className="field"
                    value={form.order_link ?? ""}
                    onChange={(e) => update("order_link", e.target.value)}
                    placeholder="https://"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-start gap-3 mb-5">
              <IconBadge icon={<Languages size={18} />} tint="teal" size="md" />
              <div>
                <h2 className="text-lg font-medium">Website language</h2>
                <p className="text-sm text-[oklch(0.45_0.02_265)]">
                  The language we'll write your site in. You can't change this
                  later without rebuilding.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = form.language === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => update("language", lang)}
                    className={
                      active
                        ? "rounded-2xl border-2 border-[var(--color-ember)] bg-[var(--tint-teal)] p-4 text-left transition"
                        : "rounded-2xl border border-[var(--color-line)] bg-white p-4 text-left hover:border-[oklch(0.85_0.02_270)] transition"
                    }
                    aria-pressed={active}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {LANGUAGE_LABELS[lang]}
                      </span>
                      {active && (
                        <Check
                          size={16}
                          className="text-[var(--color-ember)]"
                        />
                      )}
                    </div>
                    <p className="text-xs text-[oklch(0.50_0.02_265)] mt-1">
                      {lang === "en"
                        ? "English copy across the whole site"
                        : "Spanish (castellano neutral) across the whole site"}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="flex items-start gap-3 mb-5">
              <IconBadge icon={<Palette size={18} />} tint="violet" size="md" />
              <div>
                <h2 className="text-lg font-medium">Color theme</h2>
                <p className="text-sm text-[oklch(0.45_0.02_265)]">
                  The accent color across your site (section labels, primary
                  button, link decorations). You can't change this later
                  without rebuilding.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {SUPPORTED_THEMES.map((key) => {
                const def = THEMES[key];
                const active = form.theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => update("theme", key)}
                    aria-pressed={active}
                    title={def.label}
                    className={
                      active
                        ? "flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[var(--color-ink)] bg-white px-3 py-2.5 transition"
                        : "flex flex-col items-center gap-1.5 rounded-2xl border border-[var(--color-line)] bg-white px-3 py-2.5 hover:border-[oklch(0.85_0.02_270)] transition"
                    }
                  >
                    <span
                      aria-hidden
                      className="relative inline-block h-9 w-9 rounded-full"
                      style={{ background: def.accent }}
                    >
                      {active && (
                        <span
                          className="absolute inset-0 inline-flex items-center justify-center"
                          style={{ color: def.onAccent }}
                        >
                          <Check size={16} strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className="text-xs font-medium">{def.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="flex items-start gap-3 mb-5">
              <IconBadge icon={<Share2 size={18} />} tint="rose" size="md" />
              <div>
                <h2 className="text-lg font-medium">Socials</h2>
                <p className="text-sm text-[oklch(0.45_0.02_265)]">
                  Optional. Paste the full URL from each profile and we'll
                  show links on your site.
                </p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Facebook</label>
                <input
                  type="url"
                  className="field"
                  value={form.facebook ?? ""}
                  onChange={(e) => update("facebook", e.target.value)}
                  placeholder="https://www.facebook.com/yourplace"
                  inputMode="url"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="label">Instagram</label>
                <input
                  type="url"
                  className="field"
                  value={form.instagram ?? ""}
                  onChange={(e) => update("instagram", e.target.value)}
                  placeholder="https://www.instagram.com/yourplace"
                  inputMode="url"
                  autoComplete="off"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">TikTok</label>
                <input
                  type="url"
                  className="field"
                  value={form.tiktok ?? ""}
                  onChange={(e) => update("tiktok", e.target.value)}
                  placeholder="https://www.tiktok.com/@yourplace"
                  inputMode="url"
                  autoComplete="off"
                />
              </div>
            </div>
          </div>

          {submitError && <p className="text-sm text-red-700">{submitError}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              className="btn btn-gradient px-6 py-3 text-base"
              disabled={submitting}
            >
              {submitting ? "Saving…" : "Build my website"}
              <ArrowRight size={18} />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
