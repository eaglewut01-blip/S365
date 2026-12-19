"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/session";
import { formatTimeTh, todayBangkok } from "@/lib/dates";
import type { VisitActivity } from "@/types/database";

// A second tap at the counter within this window is taken as a mistake, not a new visit.
const REPEAT_WINDOW_MS = 3 * 60 * 60 * 1000;

export async function checkInMember(memberId: string, activity?: VisitActivity) {
  const staffer = await requireRole("owner", "staff");
  const supabase = await createClient();

  if (!staffer.branch_id) return { error: "บัญชีนี้ยังไม่ได้ผูกกับสาขา" };

  const today = todayBangkok();

  const { data: recent, error: recentError } = await supabase
    .from("checkins")
    .select("checked_in_at")
    .eq("member_id", memberId)
    .gte("checked_in_at", new Date(Date.now() - REPEAT_WINDOW_MS).toISOString())
    .order("checked_in_at", { ascending: false })
    .limit(1);
  if (recentError) return { error: `ตรวจการเช็กอินล่าสุดไม่ได้: ${recentError.message}` };
  if (recent && recent.length > 0) {
    return { error: `สมาชิกคนนี้เช็กอินแล้วเมื่อ ${formatTimeTh(recent[0].checked_in_at)} น. (ภายใน 3 ชั่วโมง) ไม่ได้บันทึกซ้ำ` };
  }

  const { error: checkinError } = await supabase.from("checkins").insert({
    member_id: memberId,
    branch_id: staffer.branch_id,
    ...(activity ? { activity } : {}),
  });
  if (checkinError) return { error: checkinError.message };

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("visit_count")
    .eq("id", memberId)
    .single();
  // The check-in is saved; without the current count, leave the counter alone rather than reset it.
  if (memberError) {
    revalidatePath("/owner/checkin");
    return { error: `เช็กอินแล้ว แต่ปรับจำนวนครั้งที่มาไม่ได้: ${memberError.message}` };
  }

  const { error: updateError } = await supabase
    .from("members")
    .update({ last_visit: today, visit_count: (member?.visit_count ?? 0) + 1 })
    .eq("id", memberId);
  if (updateError) {
    revalidatePath("/owner/checkin");
    return { error: `เช็กอินแล้ว แต่ปรับจำนวนครั้งที่มาไม่ได้: ${updateError.message}` };
  }

  revalidatePath("/owner/checkin");
  return { success: true };
}
