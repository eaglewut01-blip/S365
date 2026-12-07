import type { Locale } from "@/content/site-texts";
import { getSiteContent } from "@/lib/site-content";
import { kanit } from "./fonts";
import { SiteNav } from "./SiteNav";
import { Hero } from "./Hero";
import { ZoneCards } from "./ZoneCards";
import { Ticker } from "./Ticker";
import { Gym } from "./Gym";
import { Trainers } from "./Trainers";
import { Results } from "./Results";
import { Community } from "./Community";
import { ToolsTeaser } from "./ToolsTeaser";
import { Location } from "./Location";
import { Contact } from "./Contact";
import { ArticlesSection, VideosSection } from "./pages/ContentPages";
import { SiteFooter } from "./SiteFooter";
import { MobileCtaBar } from "./MobileCtaBar";
import { HomeCentered } from "./HomeCentered";
import { HomeCenteredV2 } from "./HomeCenteredV2";
import { SiteFooterFull } from "./SiteFooterFull";

// The whole public page, shared by the Thai route (/) and the English route (/en).
// `layout="mix"`: an earlier trial (a gold line of key facts above the menu and
// the four zones as cards under the hero). `layout="centered"`: the design the
// owner picked on 6 Dec 2026, shown at /preview/home until it replaces this page.
// `layout="centered2"`: the same design with the changes from the 7 Dec 2026
// review against other gyms' sites, shown at /preview/home-2 for comparison.
export async function HomePage({ locale, layout = "current" }: { locale: Locale; layout?: "current" | "mix" | "centered" | "centered2" }) {
  const content = await getSiteContent(locale);
  if (layout === "centered2") {
    return (
      <div id="top" lang={content.ui.htmlLang} className={`${kanit.variable} font-thai`}>
        <SiteNav content={content} />
        <main>
          <HomeCenteredV2 content={content} />
        </main>
        <SiteFooterFull content={content} />
        <MobileCtaBar content={content} />
      </div>
    );
  }
  if (layout === "centered") {
    return (
      <div id="top" lang={content.ui.htmlLang} className={`${kanit.variable} font-thai`}>
        <SiteNav content={content} />
        <main>
          <HomeCentered content={content} />
        </main>
        <SiteFooter />
        <MobileCtaBar content={content} />
      </div>
    );
  }
  const mix = layout === "mix";
  const strip = mix
    ? { full: [...content.tickerItems.slice(0, 3), content.t["location.transit"]].filter(Boolean).join(" · "), short: content.t["location.transit"] || content.tickerItems[0] }
    : undefined;

  return (
    <div id="top" lang={content.ui.htmlLang} className={`${kanit.variable} font-thai`}>
      <SiteNav content={content} strip={strip} />
      <main>
        <Hero content={content} compact={mix} />
        {mix && <ZoneCards content={content} />}
        <Ticker items={content.tickerItems} />
        <Trainers content={content} />
        <Gym content={content} showZones={!mix} />
        <Results content={content} />
        <VideosSection content={content} />
        <Community content={content} />
        <ToolsTeaser content={content} />
        <ArticlesSection content={content} />
        <Location content={content} />
        <Contact content={content} />
      </main>
      <SiteFooter />
      <MobileCtaBar content={content} />
    </div>
  );
}
