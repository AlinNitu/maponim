import { Section } from "../Section";
import { Reveal } from "../Reveal";
import type { SiteContent } from "@/lib/ai/schemas";
import { SocialIcons } from "../SocialIcons";
import { getStrings, type Language } from "@/lib/i18n";

export function Practical({
  info,
  socials,
  language,
}: {
  info: SiteContent["practical"];
  socials?: SiteContent["socials"];
  language?: Language;
}) {
  const t = getStrings(language);
  const sectionT = t.sections.practical;
  const p = t.practical;

  const items: Array<{ label: string; value: string; href?: string }> = [];
  if (info.address) {
    items.push({
      label: p.address,
      value: info.address,
      href: info.map_link,
    });
  }
  if (info.phone) {
    items.push({
      label: p.phone,
      value: info.phone,
      href: `tel:${info.phone.replace(/\s+/g, "")}`,
    });
  }
  if (info.hours) items.push({ label: p.hours, value: info.hours });
  if (info.reservation_link)
    items.push({
      label: p.reservations,
      value: p.bookATable,
      href: info.reservation_link,
    });
  if (info.order_link)
    items.push({
      label: p.orderOnline,
      value: p.orderNow,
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
      eyebrow={sectionT.eyebrow}
      title={sectionT.title}
      className="bg-[var(--color-ink)] text-[var(--color-cream)]"
    >
      {items.length > 0 && (
        <ul className="grid sm:grid-cols-2 gap-5">
          {items.map((item, i) => (
            <Reveal as="li" key={i} delay={i * 60} className="border-b border-white/10 pb-4">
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
            </Reveal>
          ))}
        </ul>
      )}
      {hasSocials && socials && (
        <div
          className={items.length > 0 ? "mt-8 flex items-center gap-4" : "flex items-center gap-4"}
        >
          <span className="text-xs uppercase tracking-wide opacity-70">
            {p.followUs}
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
            title={p.mapAlt}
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
