import Link from "next/link";
import { Globe, Lock, Loader2, ArrowRight } from "lucide-react";
import { IconBadge } from "@/components/ui/IconBadge";
import { PillBadge } from "@/components/ui/PillBadge";
import {
  getTierConfig,
  PAID_PLANS_DISCONTINUED,
  DISCONTINUED_NOTICE,
  type Tier,
} from "@/lib/billing";

export interface DomainSummaryDomain {
  host: string;
  status: "provisioning" | "active" | "error";
}

export function DomainSummary({
  slug,
  tier,
  domain,
  provisioning,
}: {
  slug: string;
  tier: Tier;
  domain: DomainSummaryDomain | null;
  /** Set when user just came back from Stripe and webhook may not have fired. */
  provisioning?: string;
}) {
  // Domain purchases are discontinued: unless a domain already exists (or is
  // mid-provisioning), show a plain notice with no upgrade path.
  if (PAID_PLANS_DISCONTINUED && !domain && !provisioning) {
    return (
      <div className="card">
        <div className="flex items-start gap-3">
          <IconBadge icon={<Lock size={16} />} tint="ink" size="sm" />
          <div>
            <h3 className="text-sm font-medium">Custom domain</h3>
            <p className="text-xs text-[oklch(0.50_0.02_265)] mt-0.5">
              No longer available
            </p>
            <p className="text-xs text-[oklch(0.50_0.02_265)] mt-2">
              {DISCONTINUED_NOTICE}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // No domain entitlement on this tier: locked
  if (getTierConfig(tier).domains === 0) {
    return (
      <div className="card">
        <div className="flex items-start gap-3 mb-3">
          <IconBadge icon={<Lock size={16} />} tint="ink" size="sm" />
          <div>
            <h3 className="text-sm font-medium">Custom domain</h3>
            <p className="text-xs text-[oklch(0.50_0.02_265)] mt-0.5">
              Pro plan
            </p>
          </div>
        </div>
        <Link href="/pricing" className="btn btn-outline w-full">
          Upgrade to Pro
        </Link>
      </div>
    );
  }

  // Provisioning (either polled state or fresh checkout return)
  if (provisioning || (domain && domain.status === "provisioning")) {
    const host = provisioning ?? domain!.host;
    return (
      <Link href={`/site/${slug}/domain`} className="card block hover:border-[var(--color-ember)] transition">
        <div className="flex items-start gap-3">
          <Loader2
            size={16}
            className="text-[var(--color-ember)] animate-spin mt-1 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-medium">Provisioning…</h3>
            <p className="text-xs text-[oklch(0.50_0.02_265)] mt-0.5 truncate">
              {host}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  // Active domain
  if (domain && domain.status === "active") {
    return (
      <Link
        href={`/site/${slug}/domain`}
        className="card block hover:border-[var(--color-ember)] transition"
      >
        <div className="flex items-start gap-3 mb-2">
          <IconBadge icon={<Globe size={16} />} tint="mint" size="sm" />
          <div className="min-w-0 flex-1">
            <PillBadge tone="mint" uppercase>
              Live
            </PillBadge>
            <p className="mt-1.5 text-sm font-medium truncate">
              {domain.host}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-[oklch(0.50_0.02_265)]">
          Manage domain
          <ArrowRight size={12} />
        </span>
      </Link>
    );
  }

  // Error
  if (domain && domain.status === "error") {
    return (
      <Link
        href={`/site/${slug}/domain`}
        className="card block hover:border-[var(--color-ember)] transition"
      >
        <div className="flex items-start gap-3">
          <IconBadge icon={<Globe size={16} />} tint="rose" size="sm" />
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-red-800">Domain failed</h3>
            <p className="text-xs text-[oklch(0.50_0.02_265)] mt-0.5 truncate">
              {domain.host}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  // No domain — invite
  return (
    <Link
      href={`/site/${slug}/domain`}
      className="card block hover:border-[var(--color-ember)] transition"
    >
      <div className="flex items-start gap-3 mb-3">
        <IconBadge icon={<Globe size={16} />} tint="violet" size="sm" />
        <div>
          <h3 className="text-sm font-medium">Connect a domain</h3>
          <p className="text-xs text-[oklch(0.50_0.02_265)] mt-0.5">
            Go live at your own .com
          </p>
        </div>
      </div>
      <span className="btn btn-gradient w-full !py-2 text-sm">
        Set up domain
        <ArrowRight size={14} />
      </span>
    </Link>
  );
}
