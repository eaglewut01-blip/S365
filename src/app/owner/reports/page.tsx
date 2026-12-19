import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { addMonths, todayBangkok } from "@/lib/dates";
import type { Member } from "@/types/database";
import { ReportsClient } from "./ReportsClient";

const MONTHS_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

// The Bangkok calendar month ("YYYY-MM") of an instant. The server runs on
// UTC, and a sale is stored at Bangkok midnight (17:00 UTC the day before),
// so reading the month off the server clock would put 1st-of-month sales in
// the previous month.
const bangkokMonth = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit" });
function monthOf(instant: string): string {
  const parts = bangkokMonth.formatToParts(new Date(instant));
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return `${year}-${month}`;
}

export default async function ReportsPage() {
  const profile = await requireRole("owner", "staff");
  const supabase = await createClient();
  const branchId = profile.branch_id ?? "";

  // Six Bangkok months, oldest first, ending with the current one.
  const thisMonthStart = `${todayBangkok().slice(0, 7)}-01`;
  const months = [5, 4, 3, 2, 1, 0].map((back) => addMonths(thisMonthStart, -back).slice(0, 7));
  const windowStart = new Date(`${months[0]}-01T00:00:00+07:00`).toISOString();

  const [members, payments] = await Promise.all([
    fetchAll<Member>((from, to) => supabase.from("members").select("*").eq("branch_id", branchId).order("id").range(from, to)),
    fetchAll<{ id: string; amount: number; paid_at: string }>((from, to) =>
      supabase.from("payments").select("id, amount, paid_at").eq("branch_id", branchId).gte("paid_at", windowStart).order("paid_at").order("id").range(from, to)
    ),
  ]);

  const list = members.data;

  const buckets = months.map((month) => ({ key: month, month: MONTHS_TH[Number(month.slice(5, 7)) - 1], revenue: 0 }));
  for (const p of payments.data) {
    const bucket = buckets.find((b) => b.key === monthOf(p.paid_at));
    if (bucket) bucket.revenue += Number(p.amount);
  }
  const revenueHistory = buckets.map(({ month, revenue }) => ({ month, revenue }));

  const active = list.filter((m) => m.status === "active");
  const retentionRate = list.length > 0 ? Math.round((active.length / list.length) * 1000) / 10 : 0;
  const avgVisits = list.length > 0 ? Math.round(list.reduce((s, m) => s + m.visit_count, 0) / list.length) : 0;
  const currentMonthRevenue = revenueHistory[revenueHistory.length - 1]?.revenue ?? 0;

  const errors = [members.error && `สมาชิก: ${members.error.message}`, payments.error && `รายได้: ${payments.error.message}`].filter(Boolean);

  return (
    <>
      {/* Say so when the figures could not be read, rather than showing zeros. */}
      {errors.length > 0 && (
        <div className="mx-7 mt-7 rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
          โหลดข้อมูลรายงานไม่ครบ ตัวเลขด้านล่างอาจไม่ถูกต้อง ส่งข้อความนี้ให้ผู้ดูแลระบบ: {errors.join(" / ")}
        </div>
      )}
      <ReportsClient revenueHistory={revenueHistory} retentionRate={retentionRate} avgVisits={avgVisits} currentMonthRevenue={currentMonthRevenue} />
    </>
  );
}
