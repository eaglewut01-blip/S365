import Link from "next/link";
import type { SiteContent } from "@/lib/site-content";
import { gymJsonLd } from "@/lib/site-jsonld";
import { storefront, wall } from "@/content/media";
import { CenteredHeader, PhotoBand, SHELL, Tag } from "./HomeCentered";
import { CtaLink } from "./primitives";
import { SiteImage } from "./SiteImage";
import { localizedPath } from "./SiteNav";

// Second trial of the centred home page (design H), after comparing it with
// other gyms' home pages on 7 Dec 2026. What changed from HomeCentered:
// the free first visit is stated in the hero and the buttons lead to it, a row
// of facts replaces the repeated zone links, member results are back, the
// timetable says when it was uploaded and can be read on a phone, the
// community photos are no longer covered by text, and the page gains a
// "how to start" section, common questions, a full footer and business data
// for search engines. Every statement comes from texts already on the site.

const copy = {
  th: {
    // Same offer as on the BMI and workout plan pages.
    offer: "ครั้งแรกมาเล่นฟรี และวัด InBody ฟรี",
    offerCta: "นัดมาเล่นฟรีทางไลน์",
    lineMessage: "สนใจมาเล่นฟรีและวัด InBody ครั้งแรก",
    facts: { area: "ตารางเมตร", trainers: "เทรนเนอร์ส่วนตัว", classes: "คลาสกลุ่ม" },
    scheduleLatest: "ตารางคลาสล่าสุด",
    scheduleUploaded: "อัปโหลดเมื่อ",
    scheduleEnlarge: "แตะภาพเพื่อดูขนาดใหญ่",
    scheduleScroll: "เลื่อนไปทางขวาเพื่อดูทั้งตาราง",
    allResults: "ดูผลลัพธ์ทั้งหมด",
    reviews: "อ่านรีวิวบน Google Maps",
    startTitle: "เริ่มต้นใน 3 ขั้นตอน",
    steps: [
      { title: "ทักไลน์หรือโทรหาเรา", text: (c: SiteContent) => `บอกวันและเวลาที่สะดวกทาง LINE ${c.contact.lineId} หรือโทร ${c.contact.phoneDisplay}` },
      { title: "มาเล่นฟรีครั้งแรก", text: () => "ครั้งแรกมาเล่นฟรี และวัดองค์ประกอบร่างกายด้วยเครื่อง InBody ฟรี" },
      { title: "เลือกแพ็กเกจที่เหมาะกับคุณ", text: () => "สอบถามแพ็กเกจสมาชิกและเทรนเนอร์ส่วนตัวกับทีมงานที่ยิมได้เลย" },
    ],
    faqTitle: "คำถามที่พบบ่อย",
    faq: {
      trialQ: "ครั้งแรกมาลองเล่นได้ไหม",
      trialA: "ได้ ครั้งแรกมาเล่นฟรี และวัดองค์ประกอบร่างกายด้วยเครื่อง InBody ฟรี ทักไลน์หรือโทรมาสอบถามก่อนได้",
      priceQ: "แพ็กเกจและราคาเป็นอย่างไร",
      hoursQ: "ยิมเปิดกี่โมง",
      whereQ: "ยิมอยู่ที่ไหน เดินทางอย่างไร",
      classesQ: "มีคลาสอะไรบ้าง",
      trainerQ: "มีเทรนเนอร์ส่วนตัวไหม",
    },
    address: "ที่อยู่",
    gettingHere: "เดินทาง",
  },
  en: {
    offer: "Your first visit is free, with a free InBody scan",
    offerCta: "Book a free visit on LINE",
    lineMessage: "I'm interested in the free first visit and InBody scan.",
    facts: { area: "square metres", trainers: "personal trainers", classes: "group classes" },
    scheduleLatest: "Latest class timetable",
    scheduleUploaded: "uploaded",
    scheduleEnlarge: "Tap the image to enlarge.",
    scheduleScroll: "Scroll right to see the whole timetable.",
    allResults: "See all results",
    reviews: "Read reviews on Google Maps",
    startTitle: "Start in 3 steps",
    steps: [
      { title: "Message or call us", text: (c: SiteContent) => `Tell us the day and time that suit you on LINE ${c.contact.lineId} or call ${c.contact.phoneDisplay}.` },
      { title: "Come for a free first visit", text: () => "Your first visit is free to train, and the InBody body composition scan is free too." },
      { title: "Pick the package that fits you", text: () => "Ask the team at the gym about membership and personal training packages." },
    ],
    faqTitle: "Common questions",
    faq: {
      trialQ: "Can I try the gym first?",
      trialA: "Yes. Your first visit is free to train, and the InBody body composition scan is free too. Message us on LINE or call to ask first.",
      priceQ: "What are the packages and prices?",
      hoursQ: "When is the gym open?",
      whereQ: "Where is the gym and how do I get there?",
      classesQ: "Which classes do you run?",
      trainerQ: "Do you have personal trainers?",
    },
    address: "Address",
    gettingHere: "Getting here",
  },
};

// A quiet outlined button for "see more" links, easier to hit than a text link.
function MoreButton({ href, label, external }: { href: string; label: string; external?: boolean }) {
  const className =
    "inline-flex min-h-11 items-center justify-center rounded-[3px] border border-white/30 px-6 py-2.5 text-[15.5px] font-medium text-text-hi no-underline transition hover:border-volt hover:text-volt";
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {label}
    </a>
  ) : (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}

export function HomeCenteredV2({ content }: { content: SiteContent }) {
  const { t, ui, contact, photos, locale, classes } = content;
  const th = locale === "th";
  const c = copy[locale];
  const gymHref = localizedPath(locale, "/gym");
  const [inviteFirst, ...inviteRest] = t["contact.title"].trim().split(" ");

  // LINE official accounts can open a chat with a message already typed.
  const offerHref = contact.lineId.startsWith("@")
    ? `https://line.me/R/oaMessage/${contact.lineId}/?${encodeURIComponent(c.lineMessage)}`
    : contact.lineHref;

  const trainerLine = t["trainers.desc"].replaceAll("{count}", String(photos.trainers.length));
  const facts = [
    { value: "1,000+", label: c.facts.area },
    { value: String(photos.trainers.length), label: c.facts.trainers },
    ...(classes.items.length > 0 ? [{ value: String(classes.items.length), label: c.facts.classes }] : []),
    ...(content.hours[0] ? [{ value: content.hours[0].time.replace(/\s*น\.?\s*$/, ""), label: content.hours[0].days }] : []),
  ];

  const scheduleUrl = classes.schedule && typeof classes.schedule.src === "string" ? classes.schedule.src : undefined;
  const scheduleDate = classes.scheduleUpdated
    ? new Date(classes.scheduleUpdated).toLocaleDateString(th ? "th-TH" : "en-GB", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" })
    : "";

  const hoursLine = content.hours.map((row) => `${row.days} ${row.time}`).join(th ? " และ " : ", ");
  const faq = [
    { q: c.faq.trialQ, a: c.faq.trialA },
    ...(t["contact.note"].trim() ? [{ q: c.faq.priceQ, a: t["contact.note"] }] : []),
    { q: c.faq.hoursQ, a: hoursLine },
    { q: c.faq.whereQ, a: [t["location.address"].replace(/\s+/g, " ").trim(), t["location.transit"]].filter(Boolean).join(th ? " " : ". ") },
    ...(classes.items.length > 0 ? [{ q: c.faq.classesQ, a: [classes.items.join(", "), classes.note.trim()].filter(Boolean).join(th ? " " : ". ") }] : []),
    { q: c.faq.trainerQ, a: trainerLine },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(gymJsonLd(content)).replace(/</g, "\\u003c") }} />

      {/* Hero */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[76px] md:pt-[88px]">
        <SiteImage photo={photos.hero} fill preload sizes="100vw" className="-z-20 object-cover object-[30%_60%] md:object-[50%_60%]" />
        {/* Lighter than the first trial, so the gym floor stays visible behind the headline. */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(75%_65%_at_50%_52%,rgb(10_10_11/0.5),rgb(10_10_11/0.72))]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-base via-base/70 to-transparent" />

        <div className="mx-auto my-auto w-full max-w-[1000px] px-5 py-10 text-center md:px-8">
          <p className="text-[14px] text-text-lo md:text-[15px]">
            <span className="hidden font-heading text-[16px] tracking-[0.2em] text-[#d6d4cc] md:inline">{t["hero.eyebrow"]}</span>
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
                ? "mt-3 text-[clamp(3.6rem,17vw,5rem)] font-extrabold leading-[1.08] text-text-hi [text-shadow:0_2px_24px_rgb(0_0_0/0.55)] md:text-[clamp(4.5rem,9.4vw,9.4rem)] md:leading-[1.02]"
                : "mt-3 text-[clamp(3rem,14vw,4.2rem)] font-bold leading-[1.02] tracking-[-0.01em] text-text-hi [text-shadow:0_2px_24px_rgb(0_0_0/0.55)] md:text-[clamp(4.5rem,8.6vw,8rem)]"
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
          <p className="mx-auto mt-5 max-w-[680px] text-[1.03rem] font-light leading-relaxed text-pretty text-[#e6e4dc] [text-shadow:0_1px_12px_rgb(0_0_0/0.6)] md:text-[1.15rem]">
            {t["hero.sub"]}
          </p>

          <p className="mx-auto mt-7 w-fit rounded-full border border-volt/60 bg-black/45 px-5 py-2 text-[15.5px] font-medium text-volt md:text-[17px]">{c.offer}</p>
          <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
            <CtaLink href={offerHref} external>
              {c.offerCta}
            </CtaLink>
            <CtaLink href={contact.phoneHref} variant="secondary">
              {ui.call} {contact.phoneDisplay}
            </CtaLink>
          </div>
        </div>

        <dl className="mx-auto grid w-full max-w-[900px] grid-cols-2 gap-y-5 px-5 pb-28 md:flex md:justify-center md:pb-12">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse text-center md:border-l md:border-white/20 md:px-9 md:first:border-l-0">
              <dt className="text-[14px] font-light text-[#d6d4cc] md:text-[15px]">{fact.label}</dt>
              <dd className="font-heading text-[30px] leading-none tracking-[0.04em] text-text-hi tabular-nums md:text-[38px]">{fact.value}</dd>
            </div>
          ))}
        </dl>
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
                {/* The tiles are taller than the photos, so the photo is drawn wider than the tile: ask for enough pixels to stay sharp. */}
                <SiteImage photo={photos.zones[i]} fill sizes="(min-width: 1024px) 660px, (min-width: 768px) 100vw, 90vw" className="-z-20 object-cover" />
                <div aria-hidden className="tile-shade absolute inset-0 -z-10" />
                <div className="absolute inset-x-3 bottom-3 md:inset-x-5 md:bottom-5">
                  <p className="font-heading text-[13px] tracking-[0.2em] text-volt md:text-[14px]">{zone.label}</p>
                  {th && <h3 className="text-[1.2rem] font-semibold leading-snug text-text-hi md:text-[1.55rem]">{zone.title}</h3>}
                  <p className="mt-1 text-[12.5px] font-light leading-relaxed text-[#d6d4cc] md:text-[14.5px]">{zone.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center">
            <MoreButton href={gymHref} label={ui.seeMore} />
          </p>

          {(classes.items.length > 0 || classes.schedule) && (
            <div className="mt-16 md:mt-24">
              <CenteredHeader tag="CLASSES" title={classes.title} />
              {classes.schedule && (
                <figure className="mx-auto mt-8 max-w-3xl">
                  {/* Phones: the timetable keeps a readable width and scrolls sideways. */}
                  <div className="overflow-x-auto rounded-[3px] ring-1 ring-white/[0.08] [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin]">
                    <a href={scheduleUrl} target="_blank" rel="noopener noreferrer" className="block min-w-[720px] md:min-w-0">
                      <SiteImage photo={classes.schedule} sizes="(min-width: 768px) 768px, 720px" className="h-auto w-full" />
                    </a>
                  </div>
                  <figcaption className="mt-2.5 text-center text-sm font-light text-text-lo">
                    <span className="md:hidden">{c.scheduleScroll} </span>
                    {c.scheduleLatest}
                    {scheduleDate && ` (${c.scheduleUploaded} ${scheduleDate})`}
                    <span className="hidden md:inline"> {c.scheduleEnlarge}</span>
                  </figcaption>
                </figure>
              )}
              <ul className="mx-auto mt-8 flex max-w-[900px] flex-wrap justify-center gap-2.5">
                {classes.items.map((name) => (
                  <li key={name} className="rounded-full border border-volt/45 px-4 py-2 text-[14.5px] text-text-hi md:px-5 md:text-[16px]">
                    {name}
                  </li>
                ))}
              </ul>
              {classes.note.trim() && <p className="mx-auto mt-6 max-w-2xl text-center text-[15px] font-light leading-relaxed text-text-lo">{classes.note}</p>}
            </div>
          )}
        </div>
      </section>

      {/* Trainers */}
      <section id="trainers" className="scroll-mt-20 pb-16 md:pb-28">
        <div className={SHELL}>
          <CenteredHeader tag="TRAINERS" title={t["trainers.title"]}>
            {trainerLine}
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
                <div className="absolute inset-x-2 bottom-3 text-center md:bottom-4">
                  {trainer.title && <p className="font-heading text-[22px] tracking-[0.14em] text-text-hi md:text-[26px]">{trainer.title.toUpperCase()}</p>}
                  {/* The speciality the owner typed for this trainer in the back office, when there is one. */}
                  {trainer.caption && <p className="mt-0.5 text-[12.5px] font-light leading-snug text-[#d6d4cc] md:text-[14px]">{trainer.caption}</p>}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center">
            <MoreButton href={localizedPath(locale, "/trainers")} label={ui.seeMore} />
          </p>
        </div>
      </section>

      {/* Member results */}
      {photos.results.length > 0 && (
        <section id="results" className="scroll-mt-20 bg-[#111112] py-16 md:py-28">
          <div className={SHELL}>
            <CenteredHeader tag="RESULTS" title={t["results.title"]}>
              {t["results.desc"]}
            </CenteredHeader>
          </div>
          {/* Phones: swipe sideways so each poster stays readable. Desktop: the first four in a row. */}
          <ul
            tabIndex={0}
            aria-label={ui.resultsListLabel}
            className="mx-auto mt-10 flex max-w-[1240px] snap-x snap-mandatory scroll-pl-5 gap-2.5 overflow-x-auto px-5 pb-4 [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] md:mt-12 md:grid md:grid-cols-4 md:gap-3.5 md:overflow-visible md:px-8 md:pb-0"
          >
            {photos.results.slice(0, 4).map((result, i) => (
              <li key={i} className="w-[78vw] max-w-[380px] shrink-0 snap-start overflow-hidden rounded-[4px] md:w-auto md:max-w-none">
                <a
                  href={typeof result.src === "string" ? result.src : result.src.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={ui.openFullImage}
                  className="block transition hover:brightness-110"
                >
                  <SiteImage photo={result} sizes="(min-width: 1280px) 290px, (min-width: 768px) 25vw, 78vw" className="h-auto w-full" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-8 flex flex-col items-center justify-center gap-3 px-5 sm:flex-row">
            <MoreButton href={localizedPath(locale, "/results")} label={c.allResults} />
            <MoreButton href={t["location.map_url"]} label={c.reviews} external />
          </p>
        </section>
      )}

      {/* Community: the heading sits above the photos, so nobody's face is covered. */}
      {photos.community.length > 0 && (
        <section id="community" className="scroll-mt-20 py-16 md:py-28">
          <div className={SHELL}>
            <div className="text-center">
              <Tag>COMMUNITY</Tag>
              {/* Thai has no spaces between words, so the title may wrap only at the spaces the owner typed. */}
              <h2 className="mt-1.5 text-[clamp(2rem,7vw,4rem)] font-bold leading-[1.2] text-text-hi">
                {t["community.title"]
                  .trim()
                  .split(/\s+/)
                  .map((part, i) => (
                    <span key={i} className="inline-block">
                      {i > 0 && "\u00a0"}
                      {part}
                    </span>
                  ))}
              </h2>
              <p className="mx-auto mt-3 max-w-[640px] text-[16px] font-light leading-relaxed text-pretty text-[#cfcdc5] md:text-[17.5px]">{t["community.desc"]}</p>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-2 md:mt-12 md:h-[460px] md:grid-cols-[1.35fr_1fr_1fr] md:gap-3.5">
              {photos.community.slice(0, 3).map((photo, i) => (
                <li
                  key={i}
                  className={
                    i === 0
                      ? "relative col-span-2 aspect-[3/2] overflow-hidden rounded-[4px] md:col-span-1 md:aspect-auto"
                      : "relative aspect-[3/4] overflow-hidden rounded-[4px] md:aspect-auto"
                  }
                >
                  <SiteImage photo={photo} fill sizes="(min-width: 1280px) 620px, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                </li>
              ))}
            </ul>
            <p className="mt-8 text-center">
              <MoreButton href={localizedPath(locale, "/community")} label={ui.seeMore} />
            </p>
          </div>
        </section>
      )}

      {/* How to start, and common questions */}
      <section id="start" className="scroll-mt-20 bg-[#111112] py-16 md:py-28">
        <div className={SHELL}>
          <CenteredHeader tag="START" title={c.startTitle} />
          <ol className="mx-auto mt-10 grid max-w-[1040px] gap-3 md:mt-12 md:grid-cols-3 md:gap-3.5">
            {c.steps.map((step, i) => (
              <li key={step.title} className="rounded-[4px] border border-white/[0.09] bg-panel p-6 md:p-7">
                <p aria-hidden className="font-heading text-[44px] leading-none text-volt">
                  {i + 1}
                </p>
                <h3 className="mt-3 text-[1.3rem] font-semibold leading-snug text-text-hi">{step.title}</h3>
                <p className="mt-2 font-light leading-relaxed text-[#cfcdc5]">{step.text(content)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <CtaLink href={offerHref} external>
              {c.offerCta}
            </CtaLink>
            <CtaLink href={contact.phoneHref} variant="secondary">
              {ui.call} {contact.phoneDisplay}
            </CtaLink>
          </div>

          <div className="mx-auto mt-16 max-w-[820px] md:mt-24">
            <h2 className="text-center text-[clamp(1.75rem,6vw,2.75rem)] font-bold leading-[1.2] text-text-hi">{c.faqTitle}</h2>
            <div className="mt-7 border-t border-white/[0.12]">
              {faq.map((item) => (
                <details key={item.q} className="faq-item border-b border-white/[0.12]">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-medium text-text-hi [&::-webkit-details-marker]:hidden md:text-[18.5px]">
                    {item.q}
                    <svg aria-hidden viewBox="0 0 24 24" className="faq-mark size-5 shrink-0 fill-none stroke-volt stroke-2">
                      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                    </svg>
                  </summary>
                  <p className="pb-5 pr-9 font-light leading-relaxed text-[#cfcdc5]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Location */}
      <section id="location" className="scroll-mt-20 py-16 md:py-28">
        <div className={`${SHELL} grid items-center gap-8 md:gap-14 lg:grid-cols-[1.1fr_1fr]`}>
          <SiteImage photo={storefront} sizes="(min-width: 1024px) 620px, 100vw" className="aspect-[4/3] h-auto w-full rounded-[4px] object-cover" />
          <div>
            <Tag>LOCATION</Tag>
            <h2 className="mt-1.5 text-[clamp(2rem,7vw,3.5rem)] font-bold leading-[1.2] text-text-hi">{t["location.title"]}</h2>
            <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[15.5px] md:text-[16.5px]">
              <dt className="text-volt">{c.address}</dt>
              <dd className="whitespace-pre-line text-[#e6e4dc]">{t["location.address"]}</dd>
              {t["location.transit"] && (
                <>
                  <dt className="text-volt">{c.gettingHere}</dt>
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
        <p className="mx-auto mt-6 w-fit rounded-full border border-volt/60 bg-black/45 px-5 py-2 text-[15.5px] font-medium text-volt md:text-[17px]">{c.offer}</p>
        <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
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
