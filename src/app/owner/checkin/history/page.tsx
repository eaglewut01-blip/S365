import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { byId } from "@/lib/supabase/lookup";
import { addDays, formatDateTh, formatTimeTh, todayBangkok } from "@/lib/dates";
import { ACTIVITIES, ACTIVITY_LABEL } from "@/lib/labels";
import type { VisitActivity } from "@/types/database";

export const metadata = { title: "ประวัติเช็กอิน | S365 Fitness" };

const DAYS_BACK = 30;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PER_PAGE = 50;
const PERIODS = [
  { key: "", label: "ทั้งวัน", from: 0, to: 24 },
  { key: "morning", label: "เช้า (ก่อน 12:00)", from: 0, to: 12 },
  { key: "afternoon", label: "บ่าย (12:00 ถึง 17:00)", from: 12, to: 17 },
  { key: "evening", label: "เย็น (หลัง 17:00)", from: 17, to: 24 },
];

type Row = { id: string; member_id: string; checked_in_at: string; activity: VisitActivity | null };

// Who came, when and for what, one day at a time over the last 30 days; or
// one member's visits over those 30 days. Filters live in the address, so a
// view can be refreshed or shared.
export default async function CheckinHistoryPage({ searchParams }: { searchParams: Promise<{ d?: string; a?: string; t?: string; q?: string; m?: string; p?: string }> }) {
  const profile = await requireRole("owner", "staff");
  const supabase = await createClient();
  const asked = await searchParams;
  const today = todayBangkok();
  const oldest = addDays(today, -(DAYS_BACK - 1));

  const date = asked.d && DATE.test(asked.d) && asked.d <= today && asked.d >= oldest ? asked.d : today;
  const activity = (ACTIVITIES as string[]).includes(asked.a ?? "") || asked.a === "none" ? asked.a! : "";
  const period = PERIODS.find((p) => p.key === asked.t) ?? PERIODS[0];
  const text = (asked.q ?? "").trim().toLowerCase();
  const memberId = asked.m && /^[0-9a-f-]{36}$/.test(asked.m) ? asked.m : "";
  const page = Math.max(1, Math.floor(Number(asked.p) || 1));

  // Bangkok days, as instants: a day starts at 17:00 UTC the evening before.
  const startOf = (day: string) => new Date(`${addDays(day, -1)}T17:00:00Z`).toISOString();
  let query = supabase.from("checkins").select("id, member_id, checked_in_at, activity").eq("branch_id", profile.branch_id ?? "");
  query = memberId ? query.eq("member_id", memberId).gte("checked_in_at", startOf(oldest)) : query.gte("checked_in_at", startOf(date)).lt("checked_in_at", startOf(addDays(date, 1)));
  const { data, error } = await query.order("checked_in_at", { ascending: false }).limit(2000);

  const all = (data ?? []) as Row[];
  const members = await byId<{ id: string; name: string; phone: string | null }>(supabase, "members", "id, name, phone", all.map((r) => r.member_id));
  const hourOf = (instant: string) => Number(formatTimeTh(instant).slice(0, 2));
  const dayOf = (instant: string) => new Date(new Date(instant).getTime() + 7 * 3600e3).toISOString().slice(0, 10);

  const rows = all.filter((r) => {
    if (activity === "none" ? r.activity !== null : activity && r.activity !== activity) return false;
    const h = hourOf(r.checked_in_at);
    if (h < period.from || h >= period.to) return false;
    if (text) {
      const m = members.get(r.member_id);
      if (!m || !(m.name.toLowerCase().includes(text) || (m.phone ?? "").replace(/\D/g, "").includes(text.replace(/\D/g, "") || "\u0000"))) return false;
    }
    return true;
  });
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PER_PAGE, Math.min(page, pages) * PER_PAGE);
  const counts = Object.fromEntries(ACTIVITIES.map((a) => [a, rows.filter((r) => r.activity === a).length])) as Record<VisitActivity, number>;
  const people = new Set(rows.map((r) => r.member_id)).size;
  const person = memberId ? members.get(memberId) : undefined;

  const link = (change: Record<string, string | number>) => {
    const next = new URLSearchParams();
    const base: Record<string, string> = { d: memberId ? "" : date, a: activity, t: period.key, q: asked.q ?? "", m: memberId };
    for (const [k, v] of Object.entries({ ...base, ...change })) if (v !== "" && v !== undefined) next.set(k, String(v));
    const qs = next.toString();
    return `/owner/checkin/history${qs ? `?${qs}` : ""}`;
  };
  const navLink = "inline-flex h-9 items-center justify-center rounded-lg border border-border px-2.5 text-text-lo no-underline hover:text-text-hi";
  const chip = (on: boolean) => `inline-flex h-8 items-center rounded-full border px-3 text-[12.5px] no-underline ${on ? "border-volt bg-volt/10 font-semibold text-volt" : "border-border text-text-lo hover:text-text-hi"}`;
  const field = "h-9 rounded-lg border border-border bg-panel-raised px-2.5 text-[13px] text-text-hi";

  return (
    <div className="max-w-3xl p-4 sm:p-7">
      <Link href="/owner/checkin" className="mb-3 inline-flex items-center gap-1.5 text-[12.5px] text-text-lo no-underline hover:text-text-hi">
        <ArrowLeft size={13} /> เช็คอิน
      </Link>
      <h1 className="m-0 font-heading text-2xl font-bold text-text-hi">ประวัติเช็กอิน</h1>
      <p className="mt-1.5 mb-4 text-[13.5px] text-text-lo">ดูย้อนหลังได้ {DAYS_BACK} วัน ว่าใครมาเมื่อไร กี่โมง และมาเล่นอะไร แตะชื่อเพื่อดูทุกครั้งที่คนนั้นมาใน {DAYS_BACK} วัน</p>

      {person ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-volt bg-panel px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold text-text-hi">{person.name}</div>
            <div className="text-[12.5px] text-text-lo">
              มา {rows.length} ครั้งใน {DAYS_BACK} วันล่าสุด{rows[0] ? ` · ล่าสุด ${formatDateTh(dayOf(rows[0].checked_in_at))} ${formatTimeTh(rows[0].checked_in_at)} น.` : ""}
            </div>
          </div>
          <Link href={`/owner/members/${memberId}`} className="text-[13px] text-volt">
            ข้อมูลสมาชิก
          </Link>
          <Link href={link({ m: "", d: today })} className="text-[13px] text-text-lo underline">
            กลับไปดูรายวัน
          </Link>
        </div>
      ) : (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {date > oldest ? (
            <Link href={link({ d: addDays(date, -1), p: "" })} aria-label="วันก่อนหน้า" className={navLink}>
              <ChevronLeft size={16} />
            </Link>
          ) : (
            <span className={`${navLink} opacity-30`}>
              <ChevronLeft size={16} />
            </span>
          )}
          <div className="min-w-[150px] text-center font-body text-[14px] font-semibold text-text-hi">{date === today ? `วันนี้ · ${formatDateTh(date)}` : formatDateTh(date)}</div>
          {date < today ? (
            <Link href={link({ d: addDays(date, 1), p: "" })} aria-label="วันถัดไป" className={navLink}>
              <ChevronRight size={16} />
            </Link>
          ) : (
            <span className={`${navLink} opacity-30`}>
              <ChevronRight size={16} />
            </span>
          )}
          <form action="/owner/checkin/history" method="get" className="flex flex-wrap items-center gap-2">
            <input type="date" name="d" defaultValue={date} min={oldest} max={today} aria-label="เลือกวันที่" className={field} />
            {activity && <input type="hidden" name="a" value={activity} />}
            {period.key && <input type="hidden" name="t" value={period.key} />}
            <input type="search" name="q" defaultValue={asked.q ?? ""} placeholder="ค้นหาชื่อหรือเบอร์" aria-label="ค้นหาชื่อหรือเบอร์" className={`${field} w-44`} />
            <button type="submit" className="h-9 cursor-pointer rounded-lg border border-border-strong bg-transparent px-3.5 text-[13px] font-semibold text-text-hi hover:bg-white/5">
              ดู
            </button>
          </form>
        </div>
      )}

      <div className="mb-2 flex flex-wrap gap-1.5">
        <Link href={link({ a: "", p: "" })} className={chip(!activity)}>
          ทุกอย่าง
        </Link>
        {ACTIVITIES.map((a) => (
          <Link key={a} href={link({ a, p: "" })} className={chip(activity === a)}>
            {ACTIVITY_LABEL[a]}
          </Link>
        ))}
        <Link href={link({ a: "none", p: "" })} className={chip(activity === "none")}>
          ไม่ระบุ
        </Link>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {PERIODS.map((p) => (
          <Link key={p.key} href={link({ t: p.key, p: "" })} className={chip(period.key === p.key)}>
            {p.label}
          </Link>
        ))}
      </div>

      {error && <div className="mb-4 rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] text-text-hi">โหลดประวัติไม่ได้: {error.message}</div>}

      <div className="mb-3 text-[13px] text-text-lo">
        {rows.length} ครั้ง{memberId ? "" : ` · ${people} คน`}
        {ACTIVITIES.map((a) => (counts[a] ? ` · ${ACTIVITY_LABEL[a]} ${counts[a]}` : ""))}
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        {shown.map((r) => {
          const m = members.get(r.member_id);
          return (
            <div key={r.id} className="flex items-center justify-between gap-3 border-t border-border bg-panel px-4 py-2.5 first:border-t-0">
              <div className="min-w-0">
                {memberId ? (
                  <span className="text-[14px] text-text-hi">{formatDateTh(dayOf(r.checked_in_at))}</span>
                ) : (
                  <Link href={link({ m: r.member_id, d: "", p: "", q: "" })} className="block truncate text-[14px] text-text-hi no-underline hover:text-volt">
                    {m?.name ?? "-"}
                  </Link>
                )}
              </div>
              <div className="flex-shrink-0 text-[13px] whitespace-nowrap text-text-lo">
                {r.activity ? ACTIVITY_LABEL[r.activity] : "ไม่ระบุ"} · <span className="text-text-hi tabular-nums">{formatTimeTh(r.checked_in_at)} น.</span>
              </div>
            </div>
          );
        })}
        {shown.length === 0 && <div className="bg-panel px-4 py-6 text-center text-[13.5px] text-text-faint">ไม่มีการเช็กอินตามที่เลือก</div>}
      </div>

      {pages > 1 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-text-lo">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={link({ p: n })} className={chip(n === Math.min(page, pages))}>
              หน้า {n}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
