import { SITE_NAME } from "@/content/site";
import { storefront } from "@/content/media";
import type { SiteContent } from "./site-content";
import { siteUrl } from "./site-url";

// Business details for search engines (schema.org ExerciseGym), built from the
// same back-office texts the page shows, so the two never disagree.

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type Day = (typeof DAYS)[number];

// Longest names first, so "พฤหัส" is not read as something shorter.
const DAY_NAMES: [string, Day][] = [
  ["พฤหัสบดี", "Thursday"],
  ["พฤหัส", "Thursday"],
  ["จันทร์", "Monday"],
  ["อังคาร", "Tuesday"],
  ["พุธ", "Wednesday"],
  ["ศุกร์", "Friday"],
  ["เสาร์", "Saturday"],
  ["อาทิตย์", "Sunday"],
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
  ["sunday", "Sunday"],
];

/** Days named in a line such as "จันทร์ ถึง ศุกร์" or "Saturday and Sunday". Empty when the line is not understood. */
export function parseDays(text: string): Day[] {
  const lower = text.toLowerCase();
  if (/ทุกวัน|every ?day|daily/.test(lower)) return [...DAYS];

  const found: { at: number; day: Day }[] = [];
  let rest = lower;
  for (const [name, day] of DAY_NAMES) {
    const at = rest.indexOf(name);
    if (at === -1) continue;
    found.push({ at, day });
    // Blank the match out so a shorter name cannot match the same letters again.
    rest = rest.slice(0, at) + " ".repeat(name.length) + rest.slice(at + name.length);
  }
  found.sort((a, b) => a.at - b.at);
  const days = found.map((f) => f.day);
  if (days.length === 0) return [];

  const isRange = days.length === 2 && /ถึง|[-–—]|\bto\b/.test(lower);
  if (!isRange) return days;
  const from = DAYS.indexOf(days[0]);
  const to = DAYS.indexOf(days[1]);
  return from <= to ? DAYS.slice(from, to + 1) : [...DAYS.slice(from), ...DAYS.slice(0, to + 1)];
}

/** Opening and closing time in a line such as "06:00 – 23:00 น.". Null when the line is not understood. */
export function parseTimes(text: string): { opens: string; closes: string } | null {
  const times = [...text.matchAll(/(\d{1,2})[:.](\d{2})/g)].map((m) => `${m[1].padStart(2, "0")}:${m[2]}`);
  return times.length === 2 ? { opens: times[0], closes: times[1] } : null;
}

export function gymJsonLd(content: SiteContent) {
  const { t, contact, geo, hours, locale } = content;
  const digits = contact.phoneDisplay.replace(/\D/g, "");
  const postalCode = t["location.address"].match(/\b\d{5}\b/)?.[0];

  const openingHours = hours.flatMap((row) => {
    const days = parseDays(row.days);
    const times = parseTimes(row.time);
    return days.length > 0 && times ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: days, ...times }] : [];
  });

  return {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    name: SITE_NAME,
    url: locale === "en" ? `${siteUrl}/en` : siteUrl,
    image: `${siteUrl}${storefront.src.src}`,
    telephone: digits.startsWith("0") ? `+66${digits.slice(1)}` : contact.phoneDisplay,
    address: {
      "@type": "PostalAddress",
      streetAddress: t["location.address"].replace(/\s+/g, " ").trim(),
      addressLocality: locale === "en" ? "Bangkok" : "กรุงเทพมหานคร",
      ...(postalCode ? { postalCode } : {}),
      addressCountry: "TH",
    },
    geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng },
    hasMap: t["location.map_url"],
    ...(openingHours.length > 0 ? { openingHoursSpecification: openingHours } : {}),
    ...(contact.facebookHref ? { sameAs: [contact.facebookHref] } : {}),
  };
}
