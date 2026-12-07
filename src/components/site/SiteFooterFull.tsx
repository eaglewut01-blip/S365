import { SITE_NAME } from "@/content/site";
import type { SiteContent } from "@/lib/site-content";
import { Container, Wordmark } from "./primitives";
import { localizedPath, navLinks } from "./SiteNav";

// The fuller footer of the trial home page: where the gym is, when it is open,
// how to reach it and the same links as the header.
export function SiteFooterFull({ content }: { content: SiteContent }) {
  const { t, ui, contact, locale } = content;
  const th = locale === "th";
  // Thai headings stay in the Thai typeface without letter-spacing, which would pull vowels away from their consonants.
  const heading = th ? "text-[15px] font-medium text-volt" : "font-heading text-[15px] tracking-[0.2em] text-volt";
  const link = "text-[#d6d4cc] underline-offset-4 transition hover:text-volt hover:underline";

  return (
    <footer className="border-t border-white/[0.08] pb-28 pt-12 md:pb-10 md:pt-14">
      <Container>
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr] lg:gap-10">
          <div>
            <Wordmark className="text-[13px]" />
            <p className="mt-5 max-w-[320px] whitespace-pre-line text-[15px] font-light leading-relaxed text-[#d6d4cc]">{t["location.address"]}</p>
            {t["location.transit"] && <p className="mt-1.5 text-[15px] font-light text-text-lo">{t["location.transit"]}</p>}
            <a href={t["location.directions_url"]} target="_blank" rel="noopener noreferrer" className={`mt-3 inline-block text-[15px] ${link}`}>
              {ui.directions}
            </a>
          </div>

          <div>
            <h2 className={heading}>{th ? "เวลาเปิด" : "OPENING HOURS"}</h2>
            <dl className="mt-3 space-y-2 text-[15px]">
              {content.hours.map((row) => (
                <div key={row.days + row.time}>
                  <dt className="font-light text-text-lo">{row.days}</dt>
                  <dd className="tabular-nums text-[#e6e4dc]">{row.time}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <h2 className={heading}>{th ? "ติดต่อ" : "CONTACT"}</h2>
            <ul className="mt-3 space-y-2 text-[15px]">
              <li>
                <a href={contact.lineHref} target="_blank" rel="noopener noreferrer" className={link}>
                  LINE {contact.lineId}
                </a>
              </li>
              <li>
                <a href={contact.phoneHref} className={`tabular-nums ${link}`}>
                  {ui.call} {contact.phoneDisplay}
                </a>
              </li>
              {contact.facebookName &&
                (contact.facebookHref ? (
                  <li>
                    <a href={contact.facebookHref} target="_blank" rel="noopener noreferrer" className={link}>
                      Facebook {contact.facebookName}
                    </a>
                  </li>
                ) : (
                  <li className="text-[#d6d4cc]">Facebook {contact.facebookName}</li>
                ))}
            </ul>
          </div>

          <nav aria-label={th ? "เมนูท้ายหน้า" : "Footer menu"}>
            <h2 className={heading}>{th ? "เมนู" : "MENU"}</h2>
            <ul className="mt-3 space-y-2 text-[15px]">
              {navLinks(content).map((item) => (
                <li key={item.path}>
                  <a href={localizedPath(locale, item.path)} className={link}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-10 border-t border-white/[0.08] pt-6 text-sm text-text-faint">
          © {new Date().getFullYear()} {SITE_NAME}
        </p>
      </Container>
    </footer>
  );
}
