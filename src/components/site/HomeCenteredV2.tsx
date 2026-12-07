import type { CSSProperties } from "react";
import clsx from "clsx";
import { ArrowRight, CalendarCheck, Flame, Gauge, PersonStanding, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { SiteContent, SitePhoto } from "@/lib/site-content";
import { gymJsonLd } from "@/lib/site-jsonld";
import { gymStrip, heroSlides, storefront, trainerSecondPhotos, wall, zonePhotosTrial } from "@/content/media";
import { tools } from "@/content/tools";
import { CenteredHeader, SHELL, Tag } from "./HomeCentered";
import { HomeMotion } from "./HomeMotion";
import { CtaLink } from "./primitives";
import { SiteImage } from "./SiteImage";
import { ArticlesSection, VideosSection } from "./pages/ContentPages";
import { localizedPath } from "./SiteNav";
import { Ticker } from "./Ticker";
import { BmiQuick } from "./tools/BmiQuick";

// The home page since 8 Dec 2026. It began as the second trial of the centred
// design (design H), after comparing it with other gyms' home pages on
// 7 Dec 2026. What changed from HomeCentered:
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
//
// Third pass (same day, from the owner): the tools and guides moved here from
// the separate tools page and took the place of the class name chips; the
// trainers, member results and community photos each became a row that slides
// on its own, with the trainers three to a row; and a trainer who has a second,
// playful photo swaps to it under the pointer or on a tap.

const copy = {
  th: {
    // Same offer as on the BMI and workout plan pages.
    offer: "ครั้งแรกมาเล่นฟรี และวัด InBody ฟรี",
    offerCta: "นัดมาเล่นฟรีทางไลน์",
    lineMessage: "สนใจมาเล่นฟรีและวัด InBody ครั้งแรก",
    facts: { area: "ตารางเมตร", trainers: "เทรนเนอร์ส่วนตัว", classes: "คลาสกลุ่ม" },
    stripLabel: "ภาพอุปกรณ์และมุมต่างๆ ในยิม",
    insideGym: "ภายในยิม S365 Fitness",
    trainerStrip: "เทรนเนอร์ของ S365 Fitness",
    swapPhoto: (name: string) => `สลับรูปของเทรนเนอร์ ${name}`,
    communityStrip: "ภาพคอมมูนิตี้ของ S365 Fitness",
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
    trainerStrip: "S365 Fitness trainers",
    swapPhoto: (name: string) => `Switch trainer ${name}'s photo`,
    communityStrip: "S365 Fitness community photos",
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

// An icon for each tool card, by the tool's id in content/tools.ts.
const TOOL_ICONS: Record<string, LucideIcon> = {
  bmi: Gauge,
  workout: CalendarCheck,
  warmup: Flame,
  crowd: Users,
  stretch: PersonStanding,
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

// A row that slides sideways on its own and loops without a seam: the items are
// drawn twice, and the second set is hidden from screen readers and the keyboard.
// `min`: repeat a short list until one set has at least this many tiles, so the
// row never runs out on a wide screen. `render` gets `copy` for every repeat.
// Visitors who ask for reduced motion get a row they swipe by hand instead.
function SlideStrip<T>({
  items,
  label,
  seconds,
  min = 10,
  reverse,
  className,
  render,
}: {
  items: T[];
  label: string;
  /** How long one full loop takes. */
  seconds: number;
  min?: number;
  /** Slide to the right instead of the left. */
  reverse?: boolean;
  className?: string;
  render: (item: T, i: number, copy: boolean) => React.ReactNode;
}) {
  if (items.length === 0) return null;
  const set = Array.from({ length: Math.ceil(min / items.length) }, () => items).flat();
  return (
    <div
      data-reveal
      role="group"
      aria-label={label}
      className={clsx("photo-strip", reverse && "photo-strip-reverse", className)}
      style={{ "--strip-duration": `${seconds}s` } as CSSProperties}
    >
      <div className="photo-strip-track flex w-max">
        {[0, 1].map((half) => (
          <ul key={half} className="flex shrink-0 gap-2 pr-2 md:gap-3.5 md:pr-3.5">
            {set.map((item, i) => render(item, i, half === 1 || i >= items.length))}
          </ul>
        ))}
      </div>
    </div>
  );
}

// Width over height of a photo, for tiles that keep the photo's own shape.
function shapeOf(photo: SitePhoto) {
  const width = typeof photo.src === "string" ? photo.width : photo.src.width;
  const height = typeof photo.src === "string" ? photo.height : photo.src.height;
  return width && height ? Math.min(1.6, Math.max(0.7, width / height)) : 4 / 3;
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
  // A repeat of a photo carries no description, so screen readers meet each photo once.
  const silent = (photo: SitePhoto, copy: boolean): SitePhoto => (copy ? { ...photo, alt: "" } : photo);
  const toolList = tools.filter((tool) => tool.ready !== false);
  // The BMI calculator is used right on the page; the other tools are cards that link to their pages.
  const bmiTool = toolList.find((tool) => tool.id === "bmi");
  const toolCards = toolList.filter((tool) => tool !== bmiTool);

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
          <div data-hero-cta className="rise mt-4 flex flex-col justify-center gap-3 sm:flex-row" style={cssVar("--rise", 5)}>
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

        {/* A strip of close-ups from around the floor. */}
        <SlideStrip
          items={strip}
          label={c.stripLabel}
          seconds={70}
          className="mt-14 md:mt-20"
          render={(photo, i, copy) => (
            <li key={i} aria-hidden={copy || undefined} className="relative h-[210px] w-[158px] shrink-0 overflow-hidden rounded-[4px] bg-panel md:h-[340px] md:w-[255px]">
              <SiteImage photo={silent(photo, copy)} fill sizes="(min-width: 768px) 255px, 158px" className="object-cover" />
            </li>
          )}
        />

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
          </div>
        )}

        {/* Tools and guides, where the class names used to be listed. The separate tools page was taken down. */}
        {toolList.length > 0 && (
          <div id="tools" className={`${SHELL} mt-12 scroll-mt-24 md:mt-16`}>
            <div data-reveal className="text-center">
              <Tag>{ui.toolsEyebrow}</Tag>
              <h2 className="mt-1 text-[clamp(1.6rem,5.5vw,2.5rem)] font-bold leading-[1.2] text-text-hi">{ui.toolsTitle}</h2>
              <p className="mt-2 text-[15.5px] font-light text-[#cfcdc5] md:text-[16.5px]">{ui.toolsDesc}</p>
            </div>
            {/* The BMI calculator works right here; the other tools are cards beside it (under it on a phone). */}
            <div className={clsx("mt-7 grid gap-2 md:gap-3.5", bmiTool && "lg:grid-cols-[1.05fr_1fr]")}>
              {bmiTool && (
                <div data-reveal>
                  <BmiQuick locale={locale} lineId={contact.lineId} lineHref={contact.lineHref} fullHref={localizedPath(locale, bmiTool.path)} />
                </div>
              )}
              {/* Phones: one card to a row, icon beside the text, so Thai titles are not broken mid-word. Wider screens: two to a row, icon on top. */}
              <ul data-stagger className={clsx("grid gap-2 sm:grid-cols-2 md:gap-3.5", !bmiTool && "lg:grid-cols-3")}>
                {toolCards.map((tool, i) => {
                  const Icon = TOOL_ICONS[tool.id] ?? ArrowRight;
                  return (
                    // An odd card out takes the full row.
                    <li key={tool.id} data-stagger-item className={clsx(bmiTool && toolCards.length % 2 === 1 && i === toolCards.length - 1 && "sm:col-span-2")}>
                      <Link
                        href={localizedPath(locale, tool.path)}
                        className="group flex h-full items-center gap-4 rounded-[4px] border border-white/[0.09] bg-panel p-4 no-underline transition duration-300 hover:-translate-y-1 hover:border-volt motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:flex-col sm:items-stretch sm:gap-0 md:p-6"
                      >
                        <span className="flex shrink-0 items-center justify-between gap-3">
                          <span
                            aria-hidden
                            className="grid size-11 place-items-center rounded-full bg-volt/[0.12] text-volt transition-colors duration-300 group-hover:bg-volt group-hover:text-volt-ink"
                          >
                            <Icon className="size-[22px]" strokeWidth={1.8} />
                          </span>
                          <span className="hidden font-heading text-[14px] tracking-[0.22em] text-volt sm:block">{tool.tag}</span>
                        </span>
                        <div className="min-w-0 flex-1 sm:mt-4 sm:flex-none">
                          <span className="block font-heading text-[12.5px] tracking-[0.22em] text-volt sm:hidden">{tool.tag}</span>
                          <h3 className="text-[1.1rem] font-semibold leading-snug text-text-hi md:text-[1.25rem]">{tool.title[locale]}</h3>
                          <span className="mt-1 block text-[13.5px] font-light leading-relaxed text-text-lo sm:mt-1.5 md:text-[14.5px]">{tool.desc[locale]}</span>
                        </div>
                        <span aria-hidden className="block shrink-0 text-volt sm:mt-auto sm:pt-4">
                          <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1.5 motion-reduce:transition-none" strokeWidth={2} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Trainers */}
      <section id="trainers" className="scroll-mt-20 pb-16 md:pb-28">
        <div data-reveal className={SHELL}>
          <CenteredHeader tag="TRAINERS" title={t["trainers.title"]}>
            {trainerLine}
          </CenteredHeader>
        </div>
        {/* Three large tiles to a row on a desktop (two on a tablet, one and a bit on a phone), sliding through every trainer. */}
        <div className="mx-auto mt-10 max-w-[1480px] px-5 md:mt-12 md:px-8">
          <div className="@container overflow-hidden rounded-[4px]">
            <SlideStrip
              items={photos.trainers}
              min={6}
              label={c.trainerStrip}
              seconds={Math.max(6, photos.trainers.length) * 9}
              render={(trainer, i, copy) => {
                const name = trainer.title ?? "";
                // A second, playful photo for this trainer, when the gym has given one.
                const second = trainerSecondPhotos[name.trim().toLowerCase()];
                const tile = (
                  <>
                    <SiteImage
                      photo={silent(trainer, copy)}
                      sizes="(min-width: 1024px) 470px, (min-width: 640px) 50vw, 80vw"
                      className="aspect-[3/4] h-auto w-full object-cover object-[50%_18%] transition-transform duration-700 ease-out group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                    {second && (
                      // Shown under the pointer, after a tap on a touch screen, or while the tile has keyboard focus.
                      <SiteImage
                        photo={silent(localized(second, `Trainer ${name} at S365 Fitness`), copy)}
                        fill
                        sizes="(min-width: 1024px) 470px, (min-width: 640px) 50vw, 80vw"
                        className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 motion-reduce:transition-none [@media(hover:none)]:group-has-[:checked]:opacity-100"
                      />
                    )}
                    <div aria-hidden className="tile-shade absolute inset-0" />
                    {second && (
                      <span aria-hidden className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/55 md:right-4 md:top-4">
                        <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-volt stroke-2">
                          <path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 4v4h-4M4 20v-4h4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    )}
                    <div className="absolute inset-x-2 bottom-4 text-center md:bottom-6">
                      {name && (
                        <p className="font-heading text-[28px] leading-none tracking-[0.14em] text-text-hi transition-colors duration-300 group-hover:text-volt md:text-[36px]">
                          {name.toUpperCase()}
                        </p>
                      )}
                      {/* The speciality the owner typed for this trainer in the back office, when there is one. */}
                      {trainer.caption && <p className="mt-1.5 text-[13.5px] font-light leading-snug text-[#d6d4cc] md:text-[15.5px]">{trainer.caption}</p>}
                    </div>
                  </>
                );
                return (
                  <li
                    key={i}
                    aria-hidden={copy || undefined}
                    className="group relative w-[80cqw] shrink-0 overflow-hidden rounded-[4px] bg-panel sm:w-[calc((100cqw-8px)/2)] md:w-[calc((100cqw-14px)/2)] lg:w-[calc((100cqw-28px)/3)]"
                  >
                    {second ? (
                      <label className="block cursor-pointer">
                        <input type="checkbox" tabIndex={copy ? -1 : undefined} aria-label={c.swapPhoto(name)} className="sr-only" />
                        {tile}
                      </label>
                    ) : (
                      tile
                    )}
                  </li>
                );
              }}
            />
          </div>
        </div>
        <p data-reveal className="mt-8 text-center">
          <MoreButton href={localizedPath(locale, "/trainers")} label={ui.seeMore} />
        </p>
      </section>

      {/* Member results */}
      {photos.results.length > 0 && (
        <section id="results" className="scroll-mt-20 bg-[#111112] py-16 md:py-28">
          <div data-reveal className={SHELL}>
            <CenteredHeader tag="RESULTS" title={t["results.title"]}>
              {t["results.desc"]}
            </CenteredHeader>
          </div>
          {/* Every poster in a row that slides the other way from the trainers; it stops under the pointer so a poster can be read. */}
          <SlideStrip
            items={photos.results}
            label={ui.resultsListLabel}
            seconds={Math.max(10, photos.results.length) * 7}
            reverse
            className="mt-10 md:mt-12"
            render={(result, i, copy) => (
              <li key={i} aria-hidden={copy || undefined} className="w-[72vw] max-w-[330px] shrink-0 overflow-hidden rounded-[4px] bg-panel md:w-[330px]">
                <a
                  href={typeof result.src === "string" ? result.src : result.src.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={ui.openFullImage}
                  tabIndex={copy ? -1 : undefined}
                  className="block transition duration-300 hover:brightness-110"
                >
                  <SiteImage photo={silent(result, copy)} sizes="(min-width: 768px) 330px, 72vw" className="h-auto w-full" />
                </a>
              </li>
            )}
          />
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
          </div>
          {/* Every community photo in a sliding row; each tile keeps the shape of its photo. */}
          <SlideStrip
            items={photos.communityAll.length > 0 ? photos.communityAll : photos.community}
            label={c.communityStrip}
            seconds={Math.max(10, photos.communityAll.length) * 8}
            className="mt-10 md:mt-12"
            render={(photo, i, copy) => (
              <li
                key={i}
                aria-hidden={copy || undefined}
                className="relative h-[260px] shrink-0 overflow-hidden rounded-[4px] bg-panel md:h-[440px]"
                style={{ aspectRatio: shapeOf(photo) }}
              >
                <SiteImage photo={silent(photo, copy)} fill sizes="(min-width: 768px) 660px, 400px" className="object-cover" />
              </li>
            )}
          />
          <p data-reveal className="mt-8 text-center">
            <MoreButton href={localizedPath(locale, "/community")} label={ui.seeMore} />
          </p>
        </section>
      )}

      {/* Clips the owner marked for the home page, and the newest articles. Nothing shows until there are some. */}
      <VideosSection content={content} />
      <ArticlesSection content={content} />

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
