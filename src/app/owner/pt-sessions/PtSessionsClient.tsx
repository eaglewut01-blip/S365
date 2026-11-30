"use client";

import { useMemo, useState, useTransition } from "react";
import { StatTile } from "@/components/ui/StatTile";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { SignatureView } from "@/components/SignatureView";
import { resolvePtDispute, voidPtSession } from "@/lib/actions/pt-sessions";
import { formatDateTh } from "@/lib/dates";
import type { PtStatus } from "@/types/database";

export type PtSessionRow = {
  id: string;
  date: string;
  time: string;
  status: PtStatus;
  signature: string | null;
  image: string | null;
  member: { name: string; pt_total: number; pt_remaining: number };
  trainerName: string;
  hours: number;
  price: string;
  value: number | null;
  legacy: boolean;
};

const PAGE = 100;
const money = (n: number) => n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function PtSessionsClient({ sessions, period }: { sessions: PtSessionRow[]; period: string }) {
  const [pending, startTransition] = useTransition();
  const [trainer, setTrainer] = useState("");
  const [client, setClient] = useState("");
  const [shownCount, setShownCount] = useState(PAGE);
  const [error, setError] = useState("");

  const done = useMemo(() => sessions.filter((s) => s.status === "approved"), [sessions]);
  const worth = (s: PtSessionRow) => (s.value ?? 0) * s.hours;
  const perTrainer = useMemo(() => {
    const totals = new Map<string, { hours: number; clients: Set<string>; money: number }>();
    for (const s of done) {
      const entry = totals.get(s.trainerName) ?? { hours: 0, clients: new Set<string>(), money: 0 };
      entry.hours += s.hours;
      entry.money += worth(s);
      entry.clients.add(s.member.name);
      totals.set(s.trainerName, entry);
    }
    return [...totals.entries()].map(([name, t]) => ({ name, hours: t.hours, clients: t.clients.size, money: t.money })).sort((a, b) => b.hours - a.hours);
  }, [done]);
  const text = client.trim().toLowerCase();
  const filtered = sessions.filter((s) => (!trainer || s.trainerName === trainer) && (!text || s.member.name.toLowerCase().includes(text)));
  const shown = filtered.slice(0, shownCount);
  const waiting = sessions.filter((s) => s.status !== "approved").length;
  const hoursDone = done.reduce((n, s) => n + s.hours, 0);
  const moneyDone = done.reduce((n, s) => n + worth(s), 0);

  const cancel = (s: PtSessionRow) => {
    if (!window.confirm(`ยกเลิกเซสชันของ ${s.member.name} วันที่ ${formatDateTh(s.date)} และคืน 1 ชั่วโมงให้ลูกค้า`)) return;
    setError("");
    startTransition(async () => {
      const res = await voidPtSession(s.id);
      if (res.error) setError(res.error);
    });
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-3.5">
        <StatTile label={`เทรนแล้ว${period} (ชั่วโมง)`} value={hoursDone} tone="mint" />
        <StatTile label="ลูกค้าที่มาเทรน (คน)" value={new Set(done.map((s) => s.member.name)).size} />
        <StatTile label="มูลค่าที่เทรนไป (บาท)" value={money(moneyDone)} />
        {waiting > 0 && <StatTile label="รอตรวจสอบ" value={waiting} tone="amber" />}
      </div>

      {perTrainer.length > 0 && (
        <div className="mb-5 overflow-x-auto rounded-xl border border-border bg-panel">
          <table className="w-full min-w-[480px] border-collapse text-[13.5px]">
            <thead>
              <tr className="text-left text-[12px] text-text-lo">
                <th className="px-4 py-2.5 font-medium">เทรนเนอร์</th>
                <th className="px-4 py-2.5 text-right font-medium">เทรนไป (ชั่วโมง)</th>
                <th className="px-4 py-2.5 text-right font-medium">ลูกค้า (คน)</th>
                <th className="px-4 py-2.5 text-right font-medium">มูลค่า (บาท)</th>
              </tr>
            </thead>
            <tbody>
              {perTrainer.map((t) => (
                <tr key={t.name} onClick={() => { setTrainer(trainer === t.name ? "" : t.name); setShownCount(PAGE); }} className={`cursor-pointer border-t border-border ${trainer === t.name ? "bg-volt/10" : "hover:bg-white/[0.03]"}`}>
                  <td className="px-4 py-2.5 text-text-hi">{t.name || "ไม่ระบุ"}</td>
                  <td className="px-4 py-2.5 text-right text-text-hi tabular-nums">{t.hours}</td>
                  <td className="px-4 py-2.5 text-right text-text-lo tabular-nums">{t.clients}</td>
                  <td className="px-4 py-2.5 text-right text-text-lo tabular-nums">{money(t.money)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {perTrainer.length > 1 && (
          <Select value={trainer} onChange={(e) => { setTrainer(e.target.value); setShownCount(PAGE); }} aria-label="กรองตามเทรนเนอร์" className="!w-auto">
            <option value="">เทรนเนอร์ทุกคน</option>
            {perTrainer.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name || "ไม่ระบุ"}
              </option>
            ))}
          </Select>
        )}
        <Input value={client} onChange={(e) => { setClient(e.target.value); setShownCount(PAGE); }} placeholder="ค้นหาชื่อลูกค้า" aria-label="ค้นหาชื่อลูกค้า" className="!w-56" />
        <span className="ml-auto text-[12.5px] text-text-faint">{filtered.length.toLocaleString("th-TH")} รายการ</span>
      </div>
      {error && <div className="mb-3 text-[13px] text-coral">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[860px] border-collapse bg-panel text-left text-[13px] text-text-lo">
          <thead>
            <tr className="text-xs text-text-faint">
              {["วันที่", "เทรนเนอร์", "ลูกค้า", "ชั่วโมง", "ราคา/ครั้ง", "จำนวนเงิน", "ลายเซ็น", ""].map((head, i) => (
                <th key={i} scope="col" className={`px-3 py-2.5 font-normal ${i === 3 || i === 5 ? "text-right" : ""}`}>
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.id} className="border-t border-border align-middle">
                <td className="px-3 py-2 whitespace-nowrap">
                  {formatDateTh(s.date)}
                  {s.time && <div className="text-xs text-text-faint">{s.time} น.</div>}
                </td>
                <td className="px-3 py-2 text-text-hi">{s.trainerName || "-"}</td>
                <td className="px-3 py-2">
                  <div className="text-text-hi">{s.member.name}</div>
                  <div className="text-xs text-text-faint">
                    เหลือ {s.member.pt_remaining}/{s.member.pt_total} ชม.{s.legacy ? " · จากระบบเดิม" : ""}
                  </div>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{s.hours}</td>
                <td className="px-3 py-2 tabular-nums">{s.price || "-"}</td>
                <td className="px-3 py-2 text-right text-text-hi tabular-nums">{s.value === null ? "-" : money(worth(s))}</td>
                <td className="px-3 py-2">
                  <SignatureView signature={s.signature} image={s.image} className="h-11 w-24 rounded-md" />
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {s.status === "pending" && <Badge tone="due">รอยืนยัน</Badge>}
                  {s.status === "disputed" && <Badge tone="cancelled">ลูกค้าปฏิเสธ</Badge>}
                  {s.status !== "approved" && (
                    <Button disabled={pending} onClick={() => startTransition(async () => void (await resolvePtDispute(s.id, "approved")))} className="ml-1.5 px-2.5 py-1.5 text-xs">
                      ยืนยันแทน
                    </Button>
                  )}
                  {/* Hours for imported sessions came over already counted; cancelling them would hand back an hour twice. */}
                  {!s.legacy && (
                    <Button variant="ghost" disabled={pending} onClick={() => cancel(s)} className="px-2.5 py-1.5 text-xs">
                      ยกเลิก คืนชั่วโมง
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr className="border-t border-border">
                <td colSpan={8} className="px-4 py-6 text-center text-[13.5px] text-text-faint">{`${period}ยังไม่มีเซสชัน`}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {filtered.length > shownCount && (
        <div className="mt-3">
          <Button onClick={() => setShownCount((n) => n + PAGE)}>แสดงเพิ่มอีก {Math.min(PAGE, filtered.length - shownCount)} รายการ</Button>
        </div>
      )}
    </div>
  );
}
