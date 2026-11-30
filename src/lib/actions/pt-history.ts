"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

// One session from the previous system's personal-training log, as written in
// the import file: the old member code, the trainer's name, and a small PNG
// of the signature as a data URL.
export type HistoryRow = {
  code: string;
  date: string;
  member: string | null;
  name: string;
  trainer: string;
  hours: number;
  price: string;
  value: number;
  sign?: string | null;
};

export type ImportResult = { error?: string; inserted?: number; skipped?: number; missing?: string[] };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const IMAGE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
const plain = (name: string) => name.trim().replace(/^(PT|Sale)[.\s]*/i, "").toLowerCase().replace(/\s+/g, "");

// Owner only: add a batch of old sessions. Runs again safely: a session whose
// old number is already here is updated in place (so a later file can add a
// signature that was missing), never added twice. Hours are not deducted,
// because the hours left were carried over from the previous system already.
export async function importPtHistory(rows: HistoryRow[]): Promise<ImportResult> {
  const owner = await requireRole("owner");
  if (!owner.branch_id) return { error: "บัญชีนี้ยังไม่ได้ผูกกับสาขา" };
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 300) return { error: "ข้อมูลไม่ถูกต้อง" };

  const admin = createAdminClient();
  const codes = [...new Set(rows.map((r) => r.member).filter((c): c is string => typeof c === "string" && c.length > 0 && c.length < 40))];
  const [{ data: members, error: memberError }, { data: team }] = await Promise.all([
    admin.from("members").select("id, legacy_code").eq("branch_id", owner.branch_id).in("legacy_code", codes.length ? codes : ["-"]),
    admin.from("profiles").select("id, full_name").eq("branch_id", owner.branch_id).in("role", ["owner", "staff", "trainer", "left"]),
  ]);
  if (memberError) return { error: memberError.message };
  const memberId = new Map((members ?? []).map((m) => [m.legacy_code as string, m.id as string]));
  const trainerId = new Map((team ?? []).map((t) => [plain(t.full_name), t.id as string]));

  const missing: string[] = [];
  const records = [];
  for (const r of rows) {
    if (typeof r.code !== "string" || !/^TP\d+$/.test(r.code) || !DATE.test(r.date)) continue;
    const member = r.member ? memberId.get(r.member) : undefined;
    if (!member) {
      missing.push(String(r.name ?? "").slice(0, 80));
      continue;
    }
    const trainer = typeof r.trainer === "string" ? r.trainer.slice(0, 40) : "";
    const at = new Date(`${r.date}T12:00:00+07:00`).toISOString();
    records.push({
      member_id: member,
      branch_id: owner.branch_id,
      trainer_id: trainer ? trainerId.get(plain(trainer)) ?? null : null,
      legacy_trainer: trainer || null,
      session_date: r.date,
      session_time: "00:00:00",
      status: "approved",
      logged_at: at,
      resolved_at: at,
      hours: Number.isInteger(r.hours) && r.hours >= 0 && r.hours <= 10 ? r.hours : 1,
      price_label: typeof r.price === "string" ? r.price.slice(0, 40) : null,
      session_value: Number.isFinite(r.value) ? Math.round(r.value * 100) / 100 : null,
      signature_image: typeof r.sign === "string" && r.sign.length < 60_000 && IMAGE.test(r.sign) ? r.sign : null,
      legacy_code: r.code,
    });
  }

  if (records.length) {
    const { data, error } = await admin.from("pt_sessions").upsert(records, { onConflict: "legacy_code" }).select("id");
    if (error) {
      return { error: /legacy_code|signature_image|session_value|null value in column "trainer_id"/.test(error.message) ? "ต้องรันคำสั่งฐานข้อมูลรอบล่าสุดก่อน" : error.message };
    }
    revalidatePath("/owner/pt-sessions");
    return { inserted: data?.length ?? 0, skipped: 0, missing };
  }
  return { inserted: 0, skipped: 0, missing };
}
