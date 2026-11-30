import { NextResponse, type NextRequest } from "next/server";
import writeExcelFile from "write-excel-file/node";
import { getCurrentProfile } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { byId } from "@/lib/supabase/lookup";
import { daysBetween, formatDateTh } from "@/lib/dates";
import type { PtSession } from "@/types/database";

type Cell = { value?: string | number; fontWeight?: "bold"; align?: "right" };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const bold = (value: string): Cell => ({ value, fontWeight: "bold" });

// An Excel sheet name: at most 31 characters, none of \ / ? * [ ] :, and unique.
function sheetName(name: string, taken: Set<string>): string {
  const base = (name.replace(/[\\/?*[\]:]/g, " ").trim() || "เทรนเนอร์").slice(0, 28);
  let candidate = base;
  for (let i = 2; taken.has(candidate); i++) candidate = `${base} ${i}`;
  taken.add(candidate);
  return candidate;
}

// The PT hours each trainer gave in a period, as an Excel file: a summary
// sheet for paying trainers, then one sheet per trainer listing every session.
// Owner and staff only; the shared counter account cannot download it.
export async function GET(request: NextRequest) {
  const profile = await getCurrentProfile();
  const allowed = profile && (profile.role === "owner" || (profile.role === "staff" && !profile.counter_only));
  if (!allowed || !profile.branch_id) return NextResponse.redirect(new URL("/owner/pt-sessions", request.url));

  const from = request.nextUrl.searchParams.get("from") ?? "";
  const to = request.nextUrl.searchParams.get("to") ?? "";
  if (!DATE.test(from) || !DATE.test(to) || from > to || daysBetween(from, to) > 366) {
    return NextResponse.redirect(new URL("/owner/pt-sessions", request.url));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pt_sessions")
    .select("*")
    .eq("branch_id", profile.branch_id)
    .eq("status", "approved")
    .gte("session_date", from)
    .lte("session_date", to)
    .order("session_date")
    .order("session_time")
    .limit(5000);
  if (error) return new NextResponse(`โหลดเซสชันไม่ได้: ${error.message}`, { status: 500 });

  const rows = (data ?? []) as PtSession[];
  const [members, trainers] = await Promise.all([
    byId<{ id: string; name: string; phone: string | null; pt_remaining: number }>(supabase, "members", "id, name, phone, pt_remaining", rows.map((s) => s.member_id)),
    byId<{ id: string; full_name: string }>(supabase, "profiles", "id, full_name", rows.map((s) => s.trainer_id)),
  ]);

  const byTrainer = new Map<string, PtSession[]>();
  for (const s of rows) byTrainer.set(s.trainer_id, [...(byTrainer.get(s.trainer_id) ?? []), s]);
  const order = [...byTrainer.entries()].sort((a, b) => b[1].length - a[1].length);
  const nameOf = (id: string) => trainers.get(id)?.full_name ?? "ไม่ระบุ";
  const period = from === to ? formatDateTh(from) : `${formatDateTh(from)} ถึง ${formatDateTh(to)}`;

  const summary: Cell[][] = [
    [bold(`สรุปชั่วโมงเทรน PT ${period}`)],
    [],
    [bold("เทรนเนอร์"), bold("ชั่วโมงที่เทรน"), bold("ลูกค้า (คน)"), bold("วันที่มาเทรน (วัน)")],
    ...order.map(([id, list]): Cell[] => [
      { value: nameOf(id) },
      { value: list.length, align: "right" },
      { value: new Set(list.map((s) => s.member_id)).size, align: "right" },
      { value: new Set(list.map((s) => s.session_date)).size, align: "right" },
    ]),
    [bold("รวม"), { value: rows.length, fontWeight: "bold", align: "right" }, { value: new Set(rows.map((s) => s.member_id)).size, fontWeight: "bold", align: "right" }, {}],
  ];

  const taken = new Set<string>(["สรุป"]);
  const sheets = [
    { data: summary, sheet: "สรุป", columns: [{ width: 24 }, { width: 16 }, { width: 14 }, { width: 18 }] },
    ...order.map(([id, list]) => ({
      sheet: sheetName(nameOf(id), taken),
      columns: [{ width: 6 }, { width: 14 }, { width: 8 }, { width: 34 }, { width: 14 }, { width: 18 }, { width: 14 }],
      stickyRowsCount: 1,
      data: [
        [bold("ลำดับ"), bold("วันที่"), bold("เวลา"), bold("ลูกค้า"), bold("เบอร์โทร"), bold("PT เหลือตอนนี้ (ชม.)"), bold("ลูกค้าเซ็น")],
        ...list.map((s, i): Cell[] => {
          const client = members.get(s.member_id);
          return [
            { value: i + 1, align: "right" },
            { value: formatDateTh(s.session_date) },
            { value: s.session_time.slice(0, 5) },
            { value: client?.name ?? "-" },
            { value: client?.phone ?? "" },
            { value: client?.pt_remaining ?? 0, align: "right" },
            { value: s.signature ? "เซ็นแล้ว" : "ยืนยันโดยพนักงาน" },
          ];
        }),
        [{}, bold("รวม"), {}, { value: `${list.length} ชั่วโมง · ${new Set(list.map((s) => s.member_id)).size} คน`, fontWeight: "bold" }],
      ] as Cell[][],
    })),
  ];

  const buffer = await writeExcelFile(sheets).toBuffer();
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="s365-pt-${from}-to-${to}.xlsx"`,
      "cache-control": "no-store",
    },
  });
}
