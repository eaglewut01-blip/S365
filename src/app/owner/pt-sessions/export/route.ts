import { NextResponse, type NextRequest } from "next/server";
import writeExcelFile from "write-excel-file/node";
import { getCurrentProfile } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { byId } from "@/lib/supabase/lookup";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { dataUrlPng, signaturePng } from "@/lib/signature-png";
import { daysBetween, formatDateTh } from "@/lib/dates";
import type { PtSession } from "@/types/database";

type Cell = { value?: string | number; fontWeight?: "bold"; align?: "right"; format?: string; height?: number };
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
  const { data: rows, error } = await fetchAll<PtSession>((start, stop) =>
    supabase
      .from("pt_sessions")
      .select("*")
      .eq("branch_id", profile.branch_id!)
      .eq("status", "approved")
      .gte("session_date", from)
      .lte("session_date", to)
      .order("session_date")
      .order("session_time")
      .order("id")
      .range(start, stop)
  );
  if (error) return new NextResponse(`โหลดเซสชันไม่ได้: ${error.message}`, { status: 500 });

  const [members, trainers] = await Promise.all([
    byId<{ id: string; name: string; phone: string | null; pt_remaining: number }>(supabase, "members", "id, name, phone, pt_remaining", rows.map((s) => s.member_id)),
    byId<{ id: string; full_name: string }>(supabase, "profiles", "id, full_name", rows.map((s) => s.trainer_id)),
  ]);

  // Trainers who left have no account here; their name came from the previous system.
  const nameOf = (s: PtSession) => (s.trainer_id && trainers.get(s.trainer_id)?.full_name) || s.legacy_trainer || "ไม่ระบุ";
  const hoursOf = (s: PtSession) => s.hours ?? 1;
  const worth = (s: PtSession) => (s.session_value === null || s.session_value === undefined ? 0 : Number(s.session_value) * hoursOf(s));
  const sum = (list: PtSession[], f: (s: PtSession) => number) => list.reduce((n, s) => n + f(s), 0);
  const byTrainer = new Map<string, PtSession[]>();
  for (const s of rows) byTrainer.set(nameOf(s), [...(byTrainer.get(nameOf(s)) ?? []), s]);
  const order = [...byTrainer.entries()].sort((a, b) => sum(b[1], hoursOf) - sum(a[1], hoursOf));
  const period = from === to ? formatDateTh(from) : `${formatDateTh(from)} ถึง ${formatDateTh(to)}`;
  const money = (n: number): Cell => ({ value: Math.round(n * 100) / 100, align: "right", format: "#,##0.00" });

  const summary: Cell[][] = [
    [bold(`สรุปชั่วโมงเทรน PT ${period}`)],
    [],
    [bold("เทรนเนอร์"), bold("ชั่วโมงที่เทรน"), bold("ลูกค้า (คน)"), bold("วันที่มาเทรน (วัน)"), bold("มูลค่า (บาท)")],
    ...order.map(([name, list]): Cell[] => [
      { value: name },
      { value: sum(list, hoursOf), align: "right" },
      { value: new Set(list.map((s) => s.member_id)).size, align: "right" },
      { value: new Set(list.map((s) => s.session_date)).size, align: "right" },
      money(sum(list, worth)),
    ]),
    [bold("รวม"), { value: sum(rows, hoursOf), fontWeight: "bold", align: "right" }, { value: new Set(rows.map((s) => s.member_id)).size, fontWeight: "bold", align: "right" }, {}, { ...money(sum(rows, worth)), fontWeight: "bold" }],
  ];

  // One sheet per trainer, set out like the previous system's report, with
  // each signature as a picture in its row.
  const ROW_HEIGHT = 42; // points
  const taken = new Set<string>(["สรุป"]);
  const sheets = [
    { data: summary, sheet: "สรุป", columns: [{ width: 24 }, { width: 16 }, { width: 14 }, { width: 18 }, { width: 16 }] },
    ...order.map(([name, list]) => {
      const images: { content: Buffer; contentType: string; width: number; height: number; dpi: number; anchor: { row: number; column: number }; offsetX: number; offsetY: number }[] = [];
      const data: Cell[][] = [
        [bold("วันที่"), bold("เวลา"), bold("Personal Trainer"), bold("ลูกค้า"), bold("จำนวนครั้ง"), bold("ราคา/ครั้ง"), bold("จำนวนเงิน"), bold("ลายเซ็น")],
        ...list.map((s, i): Cell[] => {
          const client = members.get(s.member_id);
          const picture = dataUrlPng(s.signature_image) ?? signaturePng(s.signature);
          if (picture) images.push({ content: picture, contentType: "image/png", width: 96, height: 48, dpi: 96, anchor: { row: i + 2, column: 8 }, offsetX: 4, offsetY: 4 });
          return [
            { value: formatDateTh(s.session_date), height: ROW_HEIGHT },
            { value: s.legacy_code ? "" : s.session_time.slice(0, 5) },
            { value: name },
            { value: client?.name ?? "-" },
            { value: hoursOf(s), align: "right" },
            { value: s.price_label ?? "" },
            s.session_value === null || s.session_value === undefined ? {} : money(worth(s)),
            { value: picture ? "" : "ไม่มีลายเซ็น" },
          ];
        }),
        [bold("รวม"), {}, {}, { value: `${new Set(list.map((s) => s.member_id)).size} คน`, fontWeight: "bold" }, { value: sum(list, hoursOf), fontWeight: "bold", align: "right" }, {}, { ...money(sum(list, worth)), fontWeight: "bold" }, {}],
      ];
      return {
        sheet: sheetName(name, taken),
        columns: [{ width: 14 }, { width: 8 }, { width: 16 }, { width: 34 }, { width: 11 }, { width: 16 }, { width: 14 }, { width: 16 }],
        stickyRowsCount: 1,
        data,
        images,
      };
    }),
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
