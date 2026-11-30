"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/session";
import type { VisitActivity } from "@/types/database";

export type CheckinResult =
  | { ok: false; reason: "bad_link" | "bad_phone" | "bad_name" | "not_found" | "ask_staff" | "not_ready" | "error" }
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
export async function selfCheckin(_prev: CheckinResult | null, formData: FormData): Promise<CheckinResult> {
  const supabase = await createClient();
  const token = String(formData.get("k") || "");
  const activity = String(formData.get("activity") || "") || null;
  // Members registered without a phone number (visitors from abroad) use their name.
  const fullName = String(formData.get("full_name") || "").trim();
  const { data, error } = fullName
    ? await supabase.rpc("self_checkin_by_name", { p_token: token, p_name: fullName.slice(0, 120), p_activity: activity })
    : await supabase.rpc("self_checkin", { p_token: token, p_phone: String(formData.get("phone") || ""), p_activity: activity });
  if (error && fullName && /self_checkin_by_name/.test(error.message)) return { ok: false, reason: "not_ready" };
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
  const { error } = await supabase
    .from("branches")
    .update({ checkin_token: randomBytes(18).toString("base64url") })
    .eq("id", owner.branch_id);
  if (error) return { error: error.message };
  revalidatePath("/owner/checkin/qr");
  return { success: true };
}
