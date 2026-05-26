import { Section } from "../Section";
import type { SiteContent } from "@/lib/ai/schemas";
import { SocialIcons } from "../SocialIcons";

export function Practical({
  info,
  socials,
}: {
  info: SiteContent["practical"];
  socials?: SiteContent["socials"];
}) {
  const items: Array<{ label: string; value: string; href?: string }> = [];
  if (info.address) {
    items.push({
      label: "Address",
      value: info.address,
      href: info.map_link,
    });
  }
  if (info.phone) {
    items.push({
      label: "Phone",
      value: info.phone,
      href: `tel:${info.phone.replace(/\s+/g, "")}`,
    });
  }
  if (info.hours) items.push({ label: "Hours", value: info.hours });
  if (info.reservation_link)
    items.push({
      label: "Reservations",
      value: "Book a table",
      href: info.reservation_link,
    });
  if (info.order_link)
    items.push({
      label: "Order online",
      value: "Order now",
      href: info.order_link,
    });

  const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
  const showMap = Boolean(info.place_id && embedKey);
  const hasSocials = Boolean(
    socials?.facebook || socials?.instagram || socials?.tiktok,
  );

  if (items.length === 0 && !showMap && !hasSocials) return null;

  return (
    <Section
      eyebrow="Plan your visit"
      title="Practical info"
      className="bg-[var(--color-ink)] text-[var(--color-cream)]"
    >
      {items.length > 0 && (
        <ul className="grid sm:grid-cols-2 gap-5">
          {items.map((item, i) => (
            <li key={i} className="border-b border-white/10 pb-4">
              <div className="text-xs uppercase tracking-wide opacity-70 mb-1">
                {item.label}
              </div>
              {item.href ? (
                <a
                  href={item.href}
                  className="text-lg underline decoration-white/30 underline-offset-4 hover:decoration-white"
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                >
                  {item.value}
                </a>
              ) : (
                <div className="text-lg">{item.value}</div>
              )}
            </li>
          ))}
        </ul>
      )}
      {hasSocials && socials && (
        <div
          className={items.length > 0 ? "mt-8 flex items-center gap-4" : "flex items-center gap-4"}
        >
          <span className="text-xs uppercase tracking-wide opacity-70">
            Follow us
          </span>
          <SocialIcons
            socials={socials}
            itemClassName="h-5 w-5"
            className="flex items-center gap-4 text-[var(--color-cream)]"
          />
        </div>
      )}
      {showMap && (
        <div
          className={
            items.length > 0 || hasSocials
              ? "mt-10 aspect-[4/3] lg:aspect-[16/7] w-full overflow-hidden rounded-2xl border border-white/10"
              : "aspect-[4/3] lg:aspect-[16/7] w-full overflow-hidden rounded-2xl border border-white/10"
          }
        >
          <iframe
            title="Map"
            src={`https://www.google.com/maps/embed/v1/place?key=${embedKey}&q=place_id:${info.place_id}`}
            width="100%"
            height="100%"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="block h-full w-full border-0"
          />
        </div>
      )}
    </Section>
  );
}
