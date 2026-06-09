"use client";

import { useState } from "react";
import { ArrowLeft, User, MapPin, ShoppingCart } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { formatUsd, type DomainPriceQuote } from "@/lib/domains";
import { COUNTRIES, isValidCountryCode } from "@/lib/countries";

export interface ContactInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

const EMPTY: ContactInfo = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  zip: "",
  country: "",
};

const E164 = /^\+[1-9]\d{6,14}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(c: ContactInfo): string | null {
  if (!c.firstName.trim()) return "First name is required";
  if (!c.lastName.trim()) return "Last name is required";
  if (!EMAIL.test(c.email)) return "Enter a valid email";
  if (!E164.test(c.phone.replace(/\s+/g, "")))
    return "Phone must be in international format, e.g. +15551234567";
  if (!c.address1.trim()) return "Street address is required";
  if (!c.city.trim()) return "City is required";
  if (!c.state.trim()) return "State / region is required";
  if (!c.zip.trim()) return "ZIP / postal code is required";
  if (!c.country) return "Country is required";
  if (!isValidCountryCode(c.country)) return "Please select a valid country";
  return null;
}

export function ContactStep({
  siteId,
  choice,
  onBack,
}: {
  siteId: string;
  choice: DomainPriceQuote;
  onBack: () => void;
}) {
  const [contact, setContact] = useState<ContactInfo>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof ContactInfo>(key: K, value: ContactInfo[K]) {
    setContact((c) => ({ ...c, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const v = validate(contact);
    if (v) {
      setError(v);
      return;
    }
    if (!choice.retailCents) {
      setError("Domain price unavailable");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/domains/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_id: siteId,
          host: choice.host,
          expected_price_cents: choice.retailCents,
          contact,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Purchase failed");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Selection summary */}
      <div className="card">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <IconBadge icon={<ShoppingCart size={18} />} tint="violet" size="md" />
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-wider text-[oklch(0.50_0.02_265)]">
                You're buying
              </div>
              <div className="font-serif text-xl mt-1 break-all">
                {choice.host}
              </div>
              <div className="text-sm text-[oklch(0.50_0.02_265)] mt-1">
                {choice.retailCents
                  ? `${formatUsd(choice.retailCents)} / year`
                  : "Price unavailable"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="btn btn-ghost"
            disabled={submitting}
          >
            <ArrowLeft size={16} />
            Change
          </button>
        </div>
      </div>

      {/* Registrant info */}
      <form onSubmit={onSubmit} className="space-y-6">
        <div className="card">
          <div className="flex items-start gap-3 mb-5">
            <IconBadge icon={<User size={18} />} tint="teal" size="md" />
            <div>
              <h2 className="text-lg font-medium">Registrant details</h2>
              <p className="text-sm text-[oklch(0.50_0.02_265)]">
                Registrars require WHOIS contact info for every domain. We pass
                this to the registrar — you stay the legal owner.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field
              label="First name"
              value={contact.firstName}
              onChange={(v) => update("firstName", v)}
              required
              autoComplete="given-name"
            />
            <Field
              label="Last name"
              value={contact.lastName}
              onChange={(v) => update("lastName", v)}
              required
              autoComplete="family-name"
            />
            <Field
              label="Email"
              type="email"
              value={contact.email}
              onChange={(v) => update("email", v)}
              required
              autoComplete="email"
            />
            <Field
              label="Phone"
              hint="International format, e.g. +15551234567"
              value={contact.phone}
              onChange={(v) => update("phone", v)}
              required
              autoComplete="tel"
            />
          </div>
        </div>

        <div className="card">
          <div className="flex items-start gap-3 mb-5">
            <IconBadge icon={<MapPin size={18} />} tint="mint" size="md" />
            <div>
              <h2 className="text-lg font-medium">Mailing address</h2>
              <p className="text-sm text-[oklch(0.50_0.02_265)]">
                Used for WHOIS records. Not displayed on your site.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field
              label="Street address"
              value={contact.address1}
              onChange={(v) => update("address1", v)}
              required
              autoComplete="address-line1"
              className="sm:col-span-2"
            />
            <Field
              label="Apartment / suite (optional)"
              value={contact.address2}
              onChange={(v) => update("address2", v)}
              autoComplete="address-line2"
              className="sm:col-span-2"
            />
            <Field
              label="City"
              value={contact.city}
              onChange={(v) => update("city", v)}
              required
              autoComplete="address-level2"
            />
            <Field
              label="State / region"
              value={contact.state}
              onChange={(v) => update("state", v)}
              required
              autoComplete="address-level1"
            />
            <Field
              label="ZIP / postal code"
              value={contact.zip}
              onChange={(v) => update("zip", v)}
              required
              autoComplete="postal-code"
            />
            <div>
              <label className="label">
                Country
                <span className="text-[var(--color-ember)] ml-0.5">*</span>
              </label>
              <select
                value={contact.country}
                onChange={(e) => update("country", e.target.value)}
                required
                autoComplete="country"
                className="field"
              >
                <option value="" disabled>
                  Choose a country
                </option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-red-700">{error}</p>}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onBack}
            className="btn btn-ghost"
            disabled={submitting}
          >
            Back
          </button>
          <button
            type="submit"
            className="btn btn-gradient px-6 py-3"
            disabled={submitting}
          >
            {submitting ? "Redirecting…" : "Continue to checkout"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  hint,
  value,
  onChange,
  type = "text",
  required = false,
  autoComplete,
  maxLength,
  className,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  maxLength?: number;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="label">
        {label}
        {required && <span className="text-[var(--color-ember)] ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        autoComplete={autoComplete}
        maxLength={maxLength}
        className="field"
      />
      {hint && (
        <p className="text-xs text-[oklch(0.50_0.02_265)] mt-1">{hint}</p>
      )}
    </div>
  );
}
