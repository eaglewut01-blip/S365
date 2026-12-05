import Link from "next/link";
import type { SiteContent } from "@/lib/site-content";
import { Container } from "./primitives";
import { SiteImage } from "./SiteImage";
import { localizedPath } from "./SiteNav";

// The four zones as short cards right under the hero, so a visitor sees at a
// glance what is on the floor. Same photos and names the owner edits for the
// gym section; each card opens the gym page.
export function ZoneCards({ content }: { content: SiteContent }) {
  const href = localizedPath(content.locale, "/gym");
  return (
    <section aria-label={content.t["gym.title"]} className="bg-base pt-4 pb-10 md:pt-5 md:pb-14">
      <Container>
        <ul className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4">
          {content.zones.map((zone, i) => (
            <li key={zone.label}>
              <Link href={href} className="group relative isolate block h-[150px] overflow-hidden rounded-[4px] bg-[#2a2826] no-underline md:h-[190px]">
                <SiteImage
                  photo={content.photos.zones[i]}
                  fill
                  sizes="(min-width: 1024px) 300px, 50vw"
                  className="-z-20 object-cover brightness-[0.55] transition duration-300 group-hover:scale-[1.04] group-hover:brightness-[0.7]"
                />
                <span className="absolute inset-x-3.5 bottom-3 md:inset-x-4 md:bottom-3.5">
                  <span className="block font-heading text-[24px] leading-none tracking-[0.02em] text-text-hi md:text-[30px]">{zone.label}</span>
                  {content.locale === "th" && <span className="mt-1 block text-[13px] text-[#d9d7cf] md:text-[14px]">{zone.title}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
