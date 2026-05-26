"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PlaceDetails } from "@/lib/places/types";

interface FormState {
  name: string;
  category: string;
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
}

const EMPTY: FormState = {
  name: "",
  category: "",
  city: "",
  country: "",
  phone: "",
  address: "",
  website: "",
};

export function BusinessForm() {
  const router = useRouter();

  // URL lookup state
  const [url, setUrl] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  // Editable form state
  const [form, setForm] = useState<FormState>(EMPTY);
  const [importedReviews, setImportedReviews] = useState<string[]>([]);
  const [formVisible, setFormVisible] = useState(false);
  const [resolved, setResolved] = useState(false);

  // Submit state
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
      setForm({
        ...EMPTY,
        name: place.name,
        category: place.primaryType ?? "",
        city: place.addressComponents?.city ?? "",
        country: place.addressComponents?.country ?? "",
        phone: place.internationalPhoneNumber ?? "",
        address: place.formattedAddress,
        website: place.websiteUri ?? "",
        google_place_id: place.id,
        google_maps_uri: place.googleMapsUri,
        rating: place.rating,
        user_rating_count: place.userRatingCount,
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
      <div className="card">
        <h2 className="text-lg font-medium mb-1">Paste your Google Maps link</h2>
        <p className="text-sm text-[oklch(0.45_0.01_250)] mb-4">
          Open your business in Google Maps, tap <strong>Share</strong>, and
          paste the link below. We'll grab the name, address, phone, and
          recent reviews automatically.
        </p>
        <form onSubmit={onLookup} className="flex gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://maps.app.goo.gl/…"
            className="field"
            inputMode="url"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={resolving || !url.trim()}
            className="btn btn-primary whitespace-nowrap"
          >
            {resolving ? "Looking up…" : "Look up"}
          </button>
        </form>
        {resolveError && (
          <p className="text-sm text-red-700 mt-3">{resolveError}</p>
        )}
        {resolved && (
          <p className="text-sm text-[var(--color-sage)] mt-3">
            Found <strong>{form.name}</strong>. Review the details below and
            edit anything that's off.
            {importedReviews.length > 0 && (
              <>
                {" "}Also imported {importedReviews.length} recent review
                {importedReviews.length === 1 ? "" : "s"} from Google.
              </>
            )}
          </p>
        )}
      </div>

      {formVisible && (
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="card space-y-5">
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
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Category</label>
                <input
                  className="field"
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                  placeholder="Bar, Café, Restaurant…"
                />
              </div>
              <div>
                <label className="label">Phone</label>
                <input
                  className="field"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  placeholder="+351 …"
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
                  onChange={(e) => update("reservation_link", e.target.value)}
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

          <div className="card space-y-5">
            <div>
              <h2 className="text-lg font-medium mb-1">Socials</h2>
              <p className="text-sm text-[oklch(0.45_0.01_250)]">
                Optional. Paste the full URL from each profile and we'll show
                links on your site.
              </p>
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
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Saving…" : "Build my website →"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
