import type { CSSProperties } from "react";
import Link from "next/link";
import type { SiteContent, SitePhoto } from "@/lib/site-content";
import { gymJsonLd } from "@/lib/site-jsonld";
import { gymStrip, heroSlides, storefront, wall, zonePhotosTrial } from "@/content/media";
import { CenteredHeader, SHELL, Tag } from "./HomeCentered";
import { HomeMotion } from "./HomeMotion";
import { CtaLink } from "./primitives";
import { SiteImage } from "./SiteImage";
import { localizedPath } from "./SiteNav";
import { Ticker } from "./Ticker";

// Second trial of the centred home page (design H), after comparing it with
// other gyms' home pages on 7 Dec 2026. What changed from HomeCentered:
// the free first visit is stated in the hero and the buttons lead to it, a row
// of facts replaces the repeated zone links, member results are back, the
// timetable says when it was uploaded and can be read on a phone, the
// community photos are no longer covered by text, and the page gains a
// "how to start" section, common questions, a full footer and business data
// for search engines. Every statement comes from texts already on the site.
//
// Photos and motion (same day, second pass): the hero takes turns between three
// photos, the zone tiles use the gym's own floor photos, a strip of close-ups
// drifts past, and sections animate in as they are scrolled to (HomeMotion and
// the "Trial home page" block in globals.css). All of it stops for visitors
// who ask for reduced motion.

const copy = {
  th: {
    // Same offer as on the BMI and workout plan pages.
    offer: "ครั้งแรกมาเล่นฟรี และวัด InBody ฟรี",
    offerCta: "นัดมาเล่นฟรีทางไลน์",
    lineMessage: "สนใจมาเล่นฟรีและวัด InBody ครั้งแรก",
    facts: { area: "ตารางเมตร", trainers: "เทรนเนอร์ส่วนตัว", classes: "คลาสกลุ่ม" },
    stripLabel: "ภาพอุปกรณ์และมุมต่างๆ ในยิม",
    insideGym: "ภายในยิม S365 Fitness",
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
    stripLabel: "Equipment and corners of the gym",
    insideGym: "Inside S365 Fitness",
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

// A custom property for the motion styles: which slide this is, or where an element comes in the hero's opening order.
const cssVar = (name: "--slide" | "--rise", value: number) => ({ [name]: value }) as CSSProperties;

// A quiet outlined button for "see more" links, easier to hit than a text link.
function MoreButton({ href, label, external }: { href: string; label: string; external?: boolean }) {
  const className =
    "inline-flex min-h-11 items-center justify-center rounded-[3px] border border-white/30 px-6 py-2.5 text-[15.5px] font-medium text-text-hi no-underline transition duration-200 hover:border-volt hover:text-volt";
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

// A full-width band: a darkened photo that drifts slower than the page, with centred text on top.
function ParallaxBand({ photo, children, id }: { photo: SitePhoto; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="relative isolate scroll-mt-20 overflow-hidden px-5 py-28 text-center md:py-44">
      {/* Taller than the section, so the drift never uncovers an edge. */}
      <div data-parallax className="absolute inset-x-0 inset-y-[-10%] -z-20">
        <SiteImage photo={photo} fill sizes="100vw" className="object-cover" />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_70%_at_50%_50%,rgb(10_10_11/0.5),rgb(10_10_11/0.9))]" />
      <div className="mx-auto max-w-[980px]">{children}</div>
    </section>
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

  // The built-in photos are described in Thai; English pages get a plain English description.
  const localized = (photo: SitePhoto, english: string): SitePhoto => (th ? photo : { ...photo, alt: english });

  const slides = [photos.hero, ...heroSlides.map((photo) => localized(photo, "Members training at S365 Fitness"))];
  // A zone photo the owner uploaded wins; otherwise the trial page uses the gym's floor photos.
  const zonePhoto = (i: number) =>
    typeof photos.zones[i].src === "string" ? photos.zones[i] : localized(zonePhotosTrial[i], `${content.zones[i].title} zone at S365 Fitness`);
  const strip = gymStrip.map((photo) => localized(photo, c.insideGym));

  const trainerLine = t["trainers.desc"].replaceAll("{count}", String(photos.trainers.length));
  const facts = [
    // `count`: a plain number, which counts up from zero as the page opens.
    { value: "1,000+", label: c.facts.area, count: true },
    { value: String(photos.trainers.length), label: c.facts.trainers, count: true },
    ...(classes.items.length > 0 ? [{ value: String(classes.items.length), label: c.facts.classes, count: true }] : []),
    ...(content.hours[0] ? [{ value: content.hours[0].time.replace(/\s*น\.?\s*$/, ""), label: content.hours[0].days, count: false }] : []),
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
    <HomeMotion>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(gymJsonLd(content)).replace(/</g, "\\u003c") }} />
      <div aria-hidden className="scroll-progress fixed inset-x-0 top-0 z-[60] h-[3px] bg-volt" />

      {/* Hero */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[76px] md:pt-[88px]">
        <div data-parallax-hero className="absolute inset-0 -z-20">
          {slides.map((photo, i) => (
            <div key={i} className="hero-slide absolute inset-0" style={cssVar("--slide", i)}>
              <SiteImage
                photo={photo}
                fill
                preload={i === 0}
                sizes="100vw"
                className={i === 0 ? "object-cover object-[30%_60%] md:object-[50%_60%]" : "object-cover"}
              />
            </div>
          ))}
        </div>
        {/* Lighter than the first trial, so the gym floor stays visible behind the headline. */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(75%_65%_at_50%_52%,rgb(10_10_11/0.52),rgb(10_10_11/0.74))]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-base via-base/70 to-transparent" />

        <div className="mx-auto my-auto w-full max-w-[1000px] px-5 py-10 text-center md:px-8">
          <p className="rise text-[14px] text-text-lo md:text-[15px]" style={cssVar("--rise", 0)}>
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
            <span className="rise block" style={cssVar("--rise", 1)}>
              {t["hero.line1"]}
            </span>
            {t["hero.line2"] && (
              <span className="rise block text-volt" style={cssVar("--rise", 2)}>
                {t["hero.line2"]}
              </span>
            )}
          </h1>
          <p
            className="rise mx-auto mt-5 max-w-[680px] text-[1.03rem] font-light leading-relaxed text-pretty text-[#e6e4dc] [text-shadow:0_1px_12px_rgb(0_0_0/0.6)] md:text-[1.15rem]"
            style={cssVar("--rise", 3)}
          >
            {t["hero.sub"]}
          </p>

          <p
            className="rise mx-auto mt-7 w-fit rounded-full border border-volt/60 bg-black/45 px-5 py-2 text-[15.5px] font-medium text-volt md:text-[17px]"
            style={cssVar("--rise", 4)}
          >
            {c.offer}
          </p>
          <div className="rise mt-4 flex flex-col justify-center gap-3 sm:flex-row" style={cssVar("--rise", 5)}>
            <CtaLink href={offerHref} external className="cta-shine">
              {c.offerCta}
            </CtaLink>
            <CtaLink href={contact.phoneHref} variant="secondary">
              {ui.call} {contact.phoneDisplay}
            </CtaLink>
          </div>
        </div>

        <div className="rise" style={cssVar("--rise", 6)}>
          <dl className="mx-auto grid w-full max-w-[900px] grid-cols-2 gap-y-5 px-5 md:flex md:justify-center">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col-reverse text-center md:border-l md:border-white/20 md:px-9 md:first:border-l-0">
                <dt className="text-[14px] font-light text-[#d6d4cc] md:text-[15px]">{fact.label}</dt>
                <dd data-count={fact.count ? "" : undefined} className="font-heading text-[30px] leading-none tracking-[0.04em] text-text-hi tabular-nums md:text-[38px]">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
          {/* Which of the hero photos is showing. */}
          <div aria-hidden className="flex justify-center gap-3 pb-28 pt-7 md:pb-9">
            {slides.map((_, i) => (
              <span key={i} className="hero-dot h-[3px] w-8 rounded-full bg-white/30 first:bg-volt" style={cssVar("--slide", i)} />
            ))}
          </div>
        </div>
      </section>

      <Ticker items={content.tickerItems} />

      {/* Gym zones and classes */}
      <section id="gym" className="scroll-mt-20 py-16 md:py-28">
        <div className={SHELL}>
          <div data-reveal>
            <CenteredHeader tag="THE GYM" title={t["gym.title"]}>
              {t["gym.desc"]}
            </CenteredHeader>
          </div>
          <ul data-stagger className="mt-10 grid grid-cols-2 gap-2 md:mt-12 md:gap-3.5 lg:grid-cols-4">
            {content.zones.map((zone, i) => (
              <li key={zone.label} data-stagger-item className="group relative isolate h-[250px] overflow-hidden rounded-[4px] bg-panel md:h-[440px]">
                {/* The tiles are taller than the photos, so the photo is drawn wider than the tile: ask for enough pixels to stay sharp. */}
                <SiteImage
                  photo={zonePhoto(i)}
                  fill
                  sizes="(min-width: 1024px) 660px, (min-width: 768px) 100vw, 90vw"
                  className="-z-20 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <div aria-hidden className="tile-shade absolute inset-0 -z-10" />
                <div className="absolute inset-x-3 bottom-3 md:inset-x-5 md:bottom-5">
                  <p className="font-heading text-[13px] tracking-[0.2em] text-volt md:text-[14px]">{zone.label}</p>
                  {th && <h3 className="text-[1.2rem] font-semibold leading-snug text-text-hi md:text-[1.55rem]">{zone.title}</h3>}
                  <p className="mt-1 text-[12.5px] font-light leading-relaxed text-[#d6d4cc] md:text-[14.5px]">{zone.text}</p>
                </div>
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-volt transition-transform duration-500 ease-out group-hover:scale-x-100 motion-reduce:hidden" />
              </li>
            ))}
          </ul>
          <p data-reveal className="mt-8 text-center">
            <MoreButton href={gymHref} label={ui.seeMore} />
          </p>
        </div>

        {/* A strip of close-ups from around the floor. The second half repeats the first for a seamless loop. */}
        <div data-reveal className="photo-strip mt-14 md:mt-20" role="group" aria-label={c.stripLabel}>
          <div className="photo-strip-track flex w-max">
            {[0, 1].map((half) => (
              <ul key={half} aria-hidden={half === 1 ? true : undefined} className="flex shrink-0 gap-2 pr-2 md:gap-3.5 md:pr-3.5">
                {strip.map((photo, i) => (
                  <li key={i} className="relative h-[210px] w-[158px] shrink-0 overflow-hidden rounded-[4px] bg-panel md:h-[340px] md:w-[255px]">
                    <SiteImage photo={half === 1 ? { ...photo, alt: "" } : photo} fill sizes="(min-width: 768px) 255px, 158px" className="object-cover" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        {(classes.items.length > 0 || classes.schedule) && (
          <div className={`${SHELL} mt-16 md:mt-24`}>
            <div data-reveal>
              <CenteredHeader tag="CLASSES" title={classes.title} />
            </div>
            {classes.schedule && (
              <figure data-reveal className="mx-auto mt-8 max-w-3xl">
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
            <ul data-stagger="pop" className="mx-auto mt-8 flex max-w-[900px] flex-wrap justify-center gap-2.5">
              {classes.items.map((name) => (
                <li
                  key={name}
                  data-stagger-item
                  className="rounded-full border border-volt/45 px-4 py-2 text-[14.5px] text-text-hi transition-colors duration-200 hover:bg-volt hover:text-volt-ink md:px-5 md:text-[16px]"
                >
                  {name}
                </li>
              ))}
            </ul>
            {classes.note.trim() && (
              <p data-reveal className="mx-auto mt-6 max-w-2xl text-center text-[15px] font-light leading-relaxed text-text-lo">
                {classes.note}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Trainers */}
      <section id="trainers" className="scroll-mt-20 pb-16 md:pb-28">
        <div className={SHELL}>
          <div data-reveal>
            <CenteredHeader tag="TRAINERS" title={t["trainers.title"]}>
              {trainerLine}
            </CenteredHeader>
          </div>
          <ul data-stagger className="mt-10 grid grid-cols-2 gap-2 md:mt-12 md:grid-cols-4 md:gap-3.5">
            {photos.trainers.map((trainer, i) => (
              <li key={i} data-stagger-item className="group relative overflow-hidden rounded-[4px] bg-panel">
                <SiteImage
                  photo={trainer}
                  sizes="(min-width: 1280px) 290px, (min-width: 768px) 25vw, 50vw"
                  className="aspect-[3/4] h-auto w-full object-cover object-[50%_18%] transition-transform duration-700 ease-out group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <div aria-hidden className="tile-shade absolute inset-0" />
                <div className="absolute inset-x-2 bottom-3 text-center md:bottom-4">
                  {trainer.title && (
                    <p className="font-heading text-[22px] tracking-[0.14em] text-text-hi transition-colors duration-300 group-hover:text-volt md:text-[26px]">
                      {trainer.title.toUpperCase()}
                    </p>
                  )}
                  {/* The speciality the owner typed for this trainer in the back office, when there is one. */}
                  {trainer.caption && <p className="mt-0.5 text-[12.5px] font-light leading-snug text-[#d6d4cc] md:text-[14px]">{trainer.caption}</p>}
                </div>
              </li>
            ))}
          </ul>
          <p data-reveal className="mt-8 text-center">
            <MoreButton href={localizedPath(locale, "/trainers")} label={ui.seeMore} />
          </p>
        </div>
      </section>

      {/* Member results */}
      {photos.results.length > 0 && (
        <section id="results" className="scroll-mt-20 bg-[#111112] py-16 md:py-28">
          <div data-reveal className={SHELL}>
            <CenteredHeader tag="RESULTS" title={t["results.title"]}>
              {t["results.desc"]}
            </CenteredHeader>
          </div>
          {/* Phones: swipe sideways so each poster stays readable. Desktop: the first four in a row. */}
          <ul
            data-stagger
            tabIndex={0}
            aria-label={ui.resultsListLabel}
            className="mx-auto mt-10 flex max-w-[1240px] snap-x snap-mandatory scroll-pl-5 gap-2.5 overflow-x-auto px-5 pb-4 [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] md:mt-12 md:grid md:grid-cols-4 md:gap-3.5 md:overflow-visible md:px-8 md:pb-0"
          >
            {photos.results.slice(0, 4).map((result, i) => (
              <li key={i} data-stagger-item className="w-[78vw] max-w-[380px] shrink-0 snap-start overflow-hidden rounded-[4px] md:w-auto md:max-w-none">
                <a
                  href={typeof result.src === "string" ? result.src : result.src.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={ui.openFullImage}
                  className="block transition duration-300 hover:brightness-110"
                >
                  <SiteImage photo={result} sizes="(min-width: 1280px) 290px, (min-width: 768px) 25vw, 78vw" className="h-auto w-full" />
                </a>
              </li>
            ))}
          </ul>
          <p data-reveal className="mt-8 flex flex-col items-center justify-center gap-3 px-5 sm:flex-row">
            <MoreButton href={localizedPath(locale, "/results")} label={c.allResults} />
            <MoreButton href={t["location.map_url"]} label={c.reviews} external />
          </p>
        </section>
      )}

      {/* Community: the heading sits above the photos, so nobody's face is covered. */}
      {photos.community.length > 0 && (
        <section id="community" className="scroll-mt-20 py-16 md:py-28">
          <div className={SHELL}>
            <div data-reveal className="text-center">
              <Tag>COMMUNITY</Tag>
              {/* Thai has no spaces between words, so the title may wrap only at the spaces the owner typed. */}
              <h2 className="mt-1.5 text-[clamp(2rem,7vw,4rem)] font-bold leading-[1.2] text-text-hi">
                {t["community.title"]
                  .trim()
                  .split(/\s+/)
                  .map((part, i) => (
                    <span key={i} className="inline-block">
                      {i > 0 && " "}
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
                  data-clip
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
            <p data-reveal className="mt-8 text-center">
              <MoreButton href={localizedPath(locale, "/community")} label={ui.seeMore} />
            </p>
          </div>
        </section>
      )}

      {/* How to start, and common questions */}
      <section id="start" className="scroll-mt-20 bg-[#111112] py-16 md:py-28">
        <div className={SHELL}>
          <div data-reveal>
            <CenteredHeader tag="START" title={c.startTitle} />
          </div>
          <div className="mx-auto mt-10 max-w-[1040px] md:mt-12">
            {/* A line that draws from the first step to the last. */}
            <div data-draw aria-hidden className="mb-3.5 hidden h-[2px] bg-volt md:block" />
            <ol data-stagger className="grid gap-3 md:grid-cols-3 md:gap-3.5">
              {c.steps.map((step, i) => (
                <li key={step.title} data-stagger-item className="rounded-[4px] border border-white/[0.09] bg-panel p-6 transition-colors duration-300 hover:border-volt/50 md:p-7">
                  <p aria-hidden className="font-heading text-[44px] leading-none text-volt">
                    {i + 1}
                  </p>
                  <h3 className="mt-3 text-[1.3rem] font-semibold leading-snug text-text-hi">{step.title}</h3>
                  <p className="mt-2 font-light leading-relaxed text-[#cfcdc5]">{step.text(content)}</p>
                </li>
              ))}
            </ol>
          </div>
          <div data-reveal className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <CtaLink href={offerHref} external>
              {c.offerCta}
            </CtaLink>
            <CtaLink href={contact.phoneHref} variant="secondary">
              {ui.call} {contact.phoneDisplay}
            </CtaLink>
          </div>

          <div className="mx-auto mt-16 max-w-[820px] md:mt-24">
            <h2 data-reveal className="text-center text-[clamp(1.75rem,6vw,2.75rem)] font-bold leading-[1.2] text-text-hi">
              {c.faqTitle}
            </h2>
            <div data-stagger className="mt-7 border-t border-white/[0.12]">
              {faq.map((item) => (
                <details key={item.q} data-stagger-item className="faq-item border-b border-white/[0.12]">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-medium text-text-hi transition-colors duration-200 hover:text-volt [&::-webkit-details-marker]:hidden md:text-[18.5px]">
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
          <div data-clip className="overflow-hidden rounded-[4px]">
            <SiteImage photo={storefront} sizes="(min-width: 1024px) 620px, 100vw" className="aspect-[4/3] h-auto w-full object-cover" />
          </div>
          <div data-reveal>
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
      <ParallaxBand photo={wall} id="contact">
        <h2 data-reveal className="text-[clamp(2.5rem,10vw,5.25rem)] font-extrabold leading-[1.12] text-text-hi">
          {inviteFirst}
          {inviteRest.length > 0 && (
            <>
              <br />
              <span className="text-volt">{inviteRest.join(" ")}</span>
            </>
          )}
        </h2>
        <p data-reveal className="mx-auto mt-6 w-fit rounded-full border border-volt/60 bg-black/45 px-5 py-2 text-[15.5px] font-medium text-volt md:text-[17px]">
          {c.offer}
        </p>
        <div data-reveal className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
          <CtaLink href={contact.lineHref} external>
            {ui.addLine} {contact.lineId}
          </CtaLink>
          <CtaLink href={contact.phoneHref} variant="secondary">
            {ui.call} {contact.phoneDisplay}
          </CtaLink>
        </div>
        {t["contact.note"] && <p className="mt-5 font-light text-text-lo">{t["contact.note"]}</p>}
        <div data-reveal className="mx-auto mt-10 hidden w-max items-center gap-5 rounded-[3px] border border-white/[0.12] bg-black/40 p-4 pr-7 text-left md:flex">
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
      </ParallaxBand>
    </HomeMotion>
  );
}
