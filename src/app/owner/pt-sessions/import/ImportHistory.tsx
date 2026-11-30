"use client";

import { useState } from "react";
import Link from "next/link";
import { importPtHistory, type HistoryRow } from "@/lib/actions/pt-history";

const BATCH = 150;

// Reads the file in the browser and sends it in small batches, so a large
// history goes through without hitting the size limit of one request.
export function ImportHistory() {
  const [state, setState] = useState<{ running?: boolean; done?: number; total?: number; inserted?: number; skipped?: number; missing?: string[]; error?: string; finished?: boolean }>({});

  const run = async (file: File | undefined) => {
    if (!file) return;
    let rows: HistoryRow[];
    try {
      rows = JSON.parse(await file.text());
      if (!Array.isArray(rows) || !rows.every((r) => r && typeof r.code === "string")) throw new Error();
    } catch {
      setState({ error: "ไฟล์นี้ไม่ใช่ไฟล์ประวัติ PT ที่ได้รับ" });
      return;
    }
    let inserted = 0;
    let skipped = 0;
    const missing = new Set<string>();
    setState({ running: true, done: 0, total: rows.length });
    for (let i = 0; i < rows.length; i += BATCH) {
      let res;
      try {
        res = await importPtHistory(rows.slice(i, i + BATCH));
      } catch {
        res = { error: "การเชื่อมต่อขาด กดเลือกไฟล์เดิมอีกครั้ง ระบบจะทำต่อโดยไม่เพิ่มซ้ำ" };
      }
      if (res.error) {
        setState({ error: res.error, done: i, total: rows.length, inserted, skipped });
        return;
      }
      inserted += res.inserted ?? 0;
      skipped += res.skipped ?? 0;
      res.missing?.forEach((m) => missing.add(m));
      setState({ running: true, done: Math.min(i + BATCH, rows.length), total: rows.length, inserted, skipped });
    }
    setState({ finished: true, done: rows.length, total: rows.length, inserted, skipped, missing: [...missing] });
  };

  const pct = state.total ? Math.round(((state.done ?? 0) / state.total) * 100) : 0;
  return (
    <div className="rounded-xl border border-border bg-panel p-5">
      {!state.running && (
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-volt bg-volt px-4 py-2.5 font-body text-[14px] font-semibold text-volt-ink">
          เลือกไฟล์ประวัติ PT (.json)
          <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => void run(e.target.files?.[0])} />
        </label>
      )}
      {state.total ? (
        <div className="mt-4">
          <div className="h-2.5 overflow-hidden rounded-full bg-panel-raised">
            <div className="h-full bg-mint transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 text-[13px] text-text-lo">
            {state.done?.toLocaleString("th-TH")} จาก {state.total.toLocaleString("th-TH")} รายการ ({pct}%) · บันทึกแล้ว {state.inserted?.toLocaleString("th-TH")}
          </div>
          {state.running && <div className="mt-1 text-[12.5px] text-amber">กำลังนำเข้า อย่าปิดหน้านี้</div>}
        </div>
      ) : null}
      {state.error && <div className="mt-3 text-[13.5px] text-coral">{state.error}</div>}
      {state.finished && (
        <div className="mt-4 text-[13.5px] leading-relaxed text-text-hi">
          นำเข้าเสร็จแล้ว{" "}
          <Link href="/owner/pt-sessions" className="text-volt">
            ไปดูที่หน้าเซสชัน PT
          </Link>
          {state.missing && state.missing.length > 0 && (
            <div className="mt-2 text-[12.5px] text-text-lo">
              ข้ามไป {state.missing.length} ชื่อ เพราะไม่พบลูกค้าคนนี้ในระบบใหม่: {state.missing.slice(0, 30).join(", ")}
              {state.missing.length > 30 ? " และอื่นๆ" : ""}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
