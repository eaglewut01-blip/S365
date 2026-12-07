import Link from "next/link";
import type { SiteContent, SitePhoto } from "@/lib/site-content";
import { storefront, wall } from "@/content/media";
import { CtaLink } from "./primitives";
import { SiteImage } from "./SiteImage";
import { localizedPath } from "./SiteNav";

// The "centred" home page the owner picked from the design mock-ups (design H):
// a big centred headline over a darkened photo of the gym, then the same
// sections as the current page, each with a centred heading. Every text and
// photo comes from the same back-office data as the current page.

export const SHELL = "mx-auto w-full max-w-[1240px] px-5 md:px-8";

export function Tag({ children }: { children: React.ReactNode }) {
  return <p className="font-heading text-[16px] tracking-[0.24em] text-volt">{children}</p>;
}

export function CenteredHeader({ tag, title, children }: { tag: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="text-center">
      <Tag>{tag}</Tag>
      <h2 className="mt-1.5 text-[clamp(2rem,7vw,4rem)] font-bold leading-[1.2] text-balance text-text-hi">{title}</h2>
      {children && <p className="mx-auto mt-3 max-w-[640px] text-[16px] font-light leading-relaxed text-pretty text-[#cfcdc5] md:text-[17.5px]">{children}</p>}
    </div>
  );
}

function SeeMore({ href, label }: { href: string; label: string }) {
  return (
    <p className="mt-8 text-center">
      <Link href={href} className="font-medium text-volt underline-offset-4 hover:underline">
        {label}
      </Link>
    </p>
  );
}

// A full-width band: a darkened photo with centred text on top.
export function PhotoBand({ photo, children, id }: { photo: SitePhoto; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="relative isolate scroll-mt-20 overflow-hidden px-5 py-28 text-center md:py-44">
      <SiteImage photo={photo} fill sizes="100vw" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_70%_at_50%_50%,rgb(10_10_11/0.5),rgb(10_10_11/0.9))]" />
      <div className="mx-auto max-w-[980px]">{children}</div>
    </section>
  );
}

export function HomeCentered({ content }: { content: SiteContent }) {
  const { t, ui, contact, photos, locale } = content;
  const th = locale === "th";
  const gymHref = localizedPath(locale, "/gym");
  // The invitation is one editable line; the words after the first space go on a gold second line.
  const [inviteFirst, ...inviteRest] = t["contact.title"].trim().split(" ");

  return (
    <>
      {/* Hero */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[76px] md:pt-[88px]">
        <SiteImage photo={photos.hero} fill preload sizes="100vw" className="-z-20 object-cover object-[30%_60%] md:object-[50%_60%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_50%_55%,rgb(10_10_11/0.55),rgb(10_10_11/0.9))]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/4 bg-gradient-to-t from-base to-transparent" />

        <div className="mx-auto my-auto w-full max-w-[1000px] px-5 py-10 text-center md:px-8">
          <p className="text-[14px] text-text-lo md:text-[15px]">
            <span className="hidden font-heading text-[16px] tracking-[0.2em] md:inline">{t["hero.eyebrow"]}</span>
            {t["location.transit"] && (
              <>
                <span aria-hidden className="hidden md:inline"> · </span>
                <span className="font-medium text-volt">{t["location.transit"]}</span>
              </>
            )}
          </p>
          <h1
            className={
              th
                ? "mt-3 text-[clamp(3.6rem,17vw,5rem)] font-extrabold leading-[1.08] text-text-hi md:text-[clamp(4.5rem,9.4vw,9.4rem)] md:leading-[1.02]"
                : "mt-3 text-[clamp(3rem,14vw,4.2rem)] font-bold leading-[1.02] tracking-[-0.01em] text-text-hi md:text-[clamp(4.5rem,8.6vw,8rem)]"
            }
          >
            {t["hero.line1"]}
            {t["hero.line2"] && (
              <>
                <br />
                <span className="text-volt">{t["hero.line2"]}</span>
              </>
            )}
          </h1>
          <p className="mx-auto mt-5 max-w-[680px] text-[1.03rem] font-light leading-relaxed text-pretty text-[#dcdad2] md:text-[1.15rem]">{t["hero.sub"]}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <CtaLink href={contact.lineHref} external>
              {ui.addLine} {contact.lineId}
            </CtaLink>
            <CtaLink href={contact.phoneHref} variant="secondary">
              {ui.call} {contact.phoneDisplay}
            </CtaLink>
          </div>
        </div>

        <ul className="mx-auto grid w-full max-w-[760px] grid-cols-2 gap-y-3 px-5 pb-28 md:flex md:justify-center md:pb-10">
          {content.zones.map((zone) => (
            <li key={zone.label} className="text-center md:border-l md:border-white/20 md:px-7 md:first:border-l-0">
              <Link href={gymHref} className="block no-underline">
                <span className="block font-heading text-[15px] tracking-[0.18em] text-volt">{zone.label}</span>
                {th && <span className="block text-[16px] font-medium text-text-hi">{zone.title}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Gym zones and classes */}
      <section id="gym" className="scroll-mt-20 py-16 md:py-28">
        <div className={SHELL}>
          <CenteredHeader tag="THE GYM" title={t["gym.title"]}>
            {t["gym.desc"]}
          </CenteredHeader>
          <ul className="mt-10 grid grid-cols-2 gap-2 md:mt-12 md:gap-3.5 lg:grid-cols-4">
            {content.zones.map((zone, i) => (
              <li key={zone.label} className="relative isolate h-[250px] overflow-hidden rounded-[4px] bg-panel md:h-[440px]">
                <SiteImage photo={photos.zones[i]} fill sizes="(min-width: 1024px) 300px, 50vw" className="-z-20 object-cover" />
                <div aria-hidden className="tile-shade absolute inset-0 -z-10" />
                <div className="absolute inset-x-3 bottom-3 md:inset-x-5 md:bottom-5">
                  <p className="font-heading text-[13px] tracking-[0.2em] text-volt md:text-[14px]">{zone.label}</p>
                  {th && <h3 className="text-[1.2rem] font-semibold leading-snug text-text-hi md:text-[1.55rem]">{zone.title}</h3>}
                  <p className="mt-1 text-[12.5px] font-light leading-relaxed text-[#d6d4cc] md:text-[14.5px]">{zone.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <SeeMore href={gymHref} label={ui.seeMore} />

          {(content.classes.items.length > 0 || content.classes.schedule) && (
            <div className="mt-16 md:mt-24">
              <CenteredHeader tag="CLASSES" title={content.classes.title} />
              {content.classes.schedule && (
                <figure className="mx-auto mt-8 max-w-3xl">
                  <a
                    href={typeof content.classes.schedule.src === "string" ? content.classes.schedule.src : undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block overflow-hidden rounded-[3px] ring-1 ring-white/[0.08]"
                  >
                    <SiteImage photo={content.classes.schedule} sizes="(min-width: 768px) 768px, 100vw" className="h-auto w-full" />
                  </a>
                  <figcaption className="mt-2 text-center text-sm font-light text-text-lo">
                    {th ? "ตารางคลาสสัปดาห์นี้ แตะภาพเพื่อดูขนาดใหญ่" : "This week's class timetable. Tap the image to enlarge."}
                  </figcaption>
                </figure>
              )}
              <ul className="mx-auto mt-8 flex max-w-[900px] flex-wrap justify-center gap-2.5">
                {content.classes.items.map((name) => (
                  <li key={name} className="rounded-full border border-volt/45 px-4 py-2 text-[14.5px] text-text-hi md:px-5 md:text-[16px]">
                    {name}
                  </li>
                ))}
              </ul>
              {content.classes.note.trim() && (
                <p className="mx-auto mt-6 max-w-2xl text-center text-[15px] font-light leading-relaxed text-text-lo">{content.classes.note}</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Trainers */}
      <section id="trainers" className="scroll-mt-20 pb-16 md:pb-28">
        <div className={SHELL}>
          <CenteredHeader tag="TRAINERS" title={t["trainers.title"]}>
            {t["trainers.desc"].replaceAll("{count}", String(photos.trainers.length))}
          </CenteredHeader>
          <ul className="mt-10 grid grid-cols-2 gap-2 md:mt-12 md:grid-cols-4 md:gap-3.5">
            {photos.trainers.map((trainer, i) => (
              <li key={i} className="relative overflow-hidden rounded-[4px] bg-panel">
                <SiteImage
                  photo={trainer}
                  sizes="(min-width: 1280px) 290px, (min-width: 768px) 25vw, 50vw"
                  className="aspect-[3/4] h-auto w-full object-cover object-[50%_18%]"
                />
                <div aria-hidden className="tile-shade absolute inset-0" />
                {trainer.title && (
                  <p className="absolute inset-x-0 bottom-3 text-center font-heading text-[22px] tracking-[0.14em] text-text-hi md:bottom-4 md:text-[26px]">
                    {trainer.title.toUpperCase()}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <SeeMore href={localizedPath(locale, "/trainers")} label={ui.seeMore} />
        </div>
      </section>

      {/* Community */}
      {photos.community[0] && (
        <PhotoBand photo={photos.community[0]} id="community">
          <Tag>COMMUNITY</Tag>
          {/* Thai has no spaces between words, so break the title only at the spaces the owner typed. */}
          <h2 className="mt-2 text-[clamp(2.5rem,10vw,5.25rem)] font-extrabold leading-[1.12] text-text-hi">
            {th
              ? t["community.title"]
                  .trim()
                  .split(/\s+/)
                  .map((part, i) => (
                    <span key={i} className="block">
                      {part}
                    </span>
                  ))
              : t["community.title"]}
          </h2>
          <p className="mx-auto mt-4 max-w-[620px] text-[16px] font-light leading-relaxed text-[#dcdad2] md:text-[18px]">{t["community.desc"]}</p>
          <p className="mt-6">
            <Link href={localizedPath(locale, "/community")} className="font-medium text-volt underline-offset-4 hover:underline">
              {ui.seeMore}
            </Link>
          </p>
        </PhotoBand>
      )}

      {/* Location */}
      <section id="location" className="scroll-mt-20 py-16 md:py-28">
        <div className={`${SHELL} grid items-center gap-8 md:gap-14 lg:grid-cols-[1.1fr_1fr]`}>
          <SiteImage
            photo={storefront}
            sizes="(min-width: 1024px) 620px, 100vw"
            className="aspect-[4/3] h-auto w-full rounded-[4px] object-cover"
          />
          <div>
            <Tag>LOCATION</Tag>
            <h2 className="mt-1.5 text-[clamp(2rem,7vw,3.5rem)] font-bold leading-[1.2] text-text-hi">{t["location.title"]}</h2>
            <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[15.5px] md:text-[16.5px]">
              <dt className="text-volt">{th ? "ที่อยู่" : "Address"}</dt>
              <dd className="whitespace-pre-line text-[#e6e4dc]">{t["location.address"]}</dd>
              {t["location.transit"] && (
                <>
                  <dt className="text-volt">{th ? "เดินทาง" : "Getting here"}</dt>
                  <dd className="text-[#e6e4dc]">{t["location.transit"]}</dd>
                </>
              )}
              {content.hours.map((row) => (
                <div key={row.days + row.time} className="contents">
                  <dt className="text-volt">{row.days}</dt>
                  <dd className="tabular-nums text-[#e6e4dc]">{row.time}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <CtaLink href={t["location.directions_url"]} external>
                {ui.directions}
              </CtaLink>
              <CtaLink href={t["location.map_url"]} variant="secondary" external>
                {ui.viewListing}
              </CtaLink>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <PhotoBand photo={wall} id="contact">
        <h2 className="text-[clamp(2.5rem,10vw,5.25rem)] font-extrabold leading-[1.12] text-text-hi">
          {inviteFirst}
          {inviteRest.length > 0 && (
            <>
              <br />
              <span className="text-volt">{inviteRest.join(" ")}</span>
            </>
          )}
        </h2>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <CtaLink href={contact.lineHref} external>
            {ui.addLine} {contact.lineId}
          </CtaLink>
          <CtaLink href={contact.phoneHref} variant="secondary">
            {ui.call} {contact.phoneDisplay}
          </CtaLink>
        </div>
        {t["contact.note"] && <p className="mt-5 font-light text-text-lo">{t["contact.note"]}</p>}
        <div className="mx-auto mt-10 hidden w-max items-center gap-5 rounded-[3px] border border-white/[0.12] bg-black/40 p-4 pr-7 text-left md:flex">
          <div
            role="img"
            aria-label={`${ui.qrLabel} ${contact.lineId}`}
            className="size-[120px] overflow-hidden rounded-[2px] [&>svg]:size-full"
            dangerouslySetInnerHTML={{ __html: contact.lineQrSvg }}
          />
          <p className="leading-relaxed text-text-lo">
            <span className="block font-heading text-[15px] tracking-[0.3em] text-volt">LINE</span>
            <span className="block text-xl font-semibold text-text-hi">{contact.lineId}</span>
            {ui.qrHint}
          </p>
        </div>
      </PhotoBand>
    </>
  );
}
