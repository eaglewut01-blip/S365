"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/session";
import type { VisitActivity } from "@/types/database";

export type CheckinResult =
  | { ok: false; reason: "bad_link" | "bad_phone" | "not_found" | "ask_staff" | "slow_down" | "error" }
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

// A member checks themselves in from the front-desk QR code. No sign-in:
// the QR's secret and the registered phone number are checked by the
// database function, which is all a visitor is allowed to call.
// Members without a phone number check in at the counter (19 Dec 2026: the
// owner closed checking in by name, which anyone could guess).
export async function selfCheckin(_prev: CheckinResult | null, formData: FormData): Promise<CheckinResult> {
  const supabase = await createClient();
  const token = String(formData.get("k") || "").slice(0, 200);
  const activity = String(formData.get("activity") || "") || null;
  const phone = String(formData.get("phone") || "").slice(0, 40);
  const { data, error } = await supabase.rpc("self_checkin", { p_token: token, p_phone: phone, p_activity: activity });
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
