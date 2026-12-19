import { daysBetween, todayBangkok } from "@/lib/dates";

const bangkokDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" });

// Whole Bangkok calendar days since `dateStr` (a "YYYY-MM-DD" date or an instant).
export function daysAgo(dateStr: string | null): number {
  if (!dateStr) return Infinity;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return daysBetween(dateStr, todayBangkok());
  const instant = new Date(dateStr);
  if (Number.isNaN(instant.getTime())) return Infinity;
  return daysBetween(bangkokDate.format(instant), todayBangkok());
}

export function formatBaht(amount: number): string {
  return `฿${amount.toLocaleString("th-TH")}`;
}

const DAY_LABELS_TH = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

export function dayLabelTh(dayOfWeek: number): string {
  return DAY_LABELS_TH[dayOfWeek] ?? "-";
}

export function todayDateLabelTh(): string {
  return new Date().toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
