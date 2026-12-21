"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ACTIVITIES } from "@/lib/labels";
import { requireRole } from "@/lib/session";
import type { VisitActivity } from "@/types/database";

export type CheckinResult =
  | { ok: false; reason: "bad_link" | "bad_phone" | "bad_name" | "name_help" | "not_found" | "ask_staff" | "slow_down" | "error" }
  | { ok: true; byName: true; new: boolean }
  // Recognised, but not let in: the front desk is told about these.
  | {
      ok: false;
      reason: "expired" | "frozen" | "no_package";
      name: string;
      expires_on: string | null;
      pt_total?: number;
      pt_remaining?: number;
      promotions: { title: string; body: string }[];
    }
  | {
      ok: true;
      byName?: false;
      new: boolean;
      name: string;
      checked_in_at: string;
      activity: VisitActivity | null;
      expires_on: string | null;
      days_left: number | null;
      frozen: boolean;
      pt_total: number;
      pt_remaining: number;
      promotions: { title: string; body: string }[];
    };

// Best-effort throttle per server instance. Bound the map and keep no names.
const attempts = new Map<string, { count: number; until: number }>();
async function limitNameAttempts() {
  const h = await headers();
  const ip = (h.get("x-vercel-forwarded-for") ?? h.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 64);
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && entry.until > now) return ++entry.count > 20;
  if (attempts.size >= 2000) {
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    if (attempts.size >= 2000) return true;
  }
  attempts.set(ip, { count: 1, until: now + 60_000 });
  return false;
}

async function checkinByName(token: string, name: string, activity: VisitActivity | null): Promise<CheckinResult> {
  if (name.length > 120 || !/\p{L}/u.test(name) || /\p{Cc}/u.test(name)) return { ok: false, reason: "bad_name" };
  if (await limitNameAttempts()) return { ok: false, reason: "slow_down" };
  const admin = createAdminClient();
  const secret = await admin.from("branch_secrets").select("branch_id").eq("checkin_token", token).maybeSingle();
  let branchId = secret.data?.branch_id;
  if (secret.error) {
    // Only use the old schema when the new table or column is absent.
    if (!["42703", "42P01", "PGRST204", "PGRST205"].includes(secret.error.code)) return { ok: false, reason: "error" };
    const legacy = await admin.from("branches").select("id").eq("checkin_token", token).maybeSingle();
    if (legacy.error) return { ok: false, reason: "error" };
    branchId = legacy.data?.id;
  }
  if (!branchId) return { ok: false, reason: "bad_link" };

  // Literal full name only, ignoring case and runs of spaces. Never use the
  // old public prefix match, even on databases that still have it.
  const words = name.split(/\s+/).map(word => word.replace(/[.*+?^${}()[\]|\\]/g, "\\$&"));
  const pattern = "^\\s*" + words.join("\\s+") + "\\s*$";
  const matches = await admin.from("members").select("id")
    .eq("branch_id", branchId).neq("status", "cancelled").regexIMatch("name", pattern).limit(2);
  if (matches.error) return { ok: false, reason: "error" };
  if (matches.data.length !== 1) return { ok: false, reason: "name_help" };

  const { data, error } = await admin.rpc("checkin_member", {
    p_branch: branchId, p_member: matches.data[0].id, p_activity: activity,
  });
  if (error || !data) return { ok: false, reason: "error" };
  // Names are guessable. Do not return the member's balances, visit time,
  // promotions or reason for a refused visit, even in the action payload.
  if (data.ok !== true) return { ok: false, reason: "name_help" };
  if (data.new) revalidatePath("/tools/crowd");
  return { ok: true, byName: true, new: data.new === true };
}

export async function selfCheckin(_prev: CheckinResult | null, formData: FormData): Promise<CheckinResult> {
  const token = String(formData.get("k") || "");
  if (!token.trim() || token.length > 200) return { ok: false, reason: "bad_link" };
  const selected = formData.get("activity") as VisitActivity;
  const activity = ACTIVITIES.includes(selected) ? selected : null;
  const input = String(formData.get("identifier") ?? formData.get("phone") ?? "").trim().normalize("NFC")
    .replace(/[๐-๙]/g, digit => String(digit.charCodeAt(0) - 0x0e50));
  if (!/^[+\d\s().-]+$/.test(input)) {
    try {
      return await checkinByName(token, input, activity);
    } catch {
      return { ok: false, reason: "error" };
    }
  }
  if (input.length > 40) return { ok: false, reason: "bad_phone" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("self_checkin", { p_token: token, p_phone: input, p_activity: activity });
  if (error || !data) return { ok: false, reason: "error" };
  if (data.ok && data.new) revalidatePath("/tools/crowd");
  return data as CheckinResult;
}

// Owner: make the QR secret for this branch, or replace it. Replacing it
// stops every poster printed before from working.
export async function resetCheckinToken(): Promise<{ error?: string; success?: boolean }> {
  const owner = await requireRole("owner");
  if (!owner.branch_id) return { error: "บัญชีนี้ยังไม่ได้ผูกกับสาขา" };
  const supabase = await createClient();
  const token = randomBytes(18).toString("base64url");
  const viaRpc = await supabase.rpc("reset_checkin_token", { p_token: token });
  if (viaRpc.error && viaRpc.error.code !== "PGRST202") return { error: viaRpc.error.message };
  if (viaRpc.error) {
    const { error } = await supabase.from("branches").update({ checkin_token: token }).eq("id", owner.branch_id);
    if (error) return { error: error.message };
  }
  revalidatePath("/owner/checkin/qr");
  return { success: true };
}
