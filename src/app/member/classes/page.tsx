import { requireRole } from "@/lib/session";
import { getCurrentMember } from "@/lib/member";
import { createClient } from "@/lib/supabase/server";
import { byColumn, byId } from "@/lib/supabase/lookup";
import type { ClassRow } from "@/types/database";
import { MemberClassesClient, type ClassWithBookings } from "./MemberClassesClient";

export default async function MemberClassesPage() {
  const profile = await requireRole("member");
  const member = await getCurrentMember(profile.id);

  if (!member) {
    return (
      <div className="p-7">
        <div className="rounded-xl border border-border bg-panel p-6 text-[13.5px] text-text-faint">
          บัญชีนี้ยังไม่ได้เชื่อมกับข้อมูลสมาชิก — กรุณาติดต่อพนักงานหน้าเคาน์เตอร์
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("classes").select("*").eq("branch_id", member.branch_id).order("day_of_week").order("start_time");
  const classRows = (data ?? []) as ClassRow[];

  // Trainers and bookings are read separately rather than embedded; see lib/supabase/lookup.ts.
  const [trainers, bookings] = await Promise.all([
    byId<{ id: string; full_name: string }>(supabase, "profiles", "id, full_name", classRows.map((c) => c.trainer_id)),
    byColumn<{ id: string; class_id: string; member_id: string; status: "booked" | "waitlist" }>(supabase, "class_bookings", "id, class_id, member_id, status", "class_id", classRows.map((c) => c.id)),
  ]);
  const classes: ClassWithBookings[] = classRows.map((c) => {
    const trainer = c.trainer_id ? trainers.get(c.trainer_id) : undefined;
    return {
      ...c,
      trainer: trainer ? { full_name: trainer.full_name } : null,
      class_bookings: bookings.data.filter((b) => b.class_id === c.id).map((b) => ({ member_id: b.member_id, status: b.status })),
    };
  });
  const errors = [error, trainers.error, bookings.error].filter((e): e is { message: string } => Boolean(e));

  return (
    <>
      {/* Say so when the classes could not be read, rather than looking empty. */}
      {errors.length > 0 && (
        <div className="px-7 pt-7">
          <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
            โหลดตารางคลาสไม่ได้ กรุณาลองใหม่ หรือแจ้งพนักงานหน้าเคาน์เตอร์: {errors.map((e) => e.message).join(" / ")}
          </div>
        </div>
      )}
      <MemberClassesClient classes={classes} memberId={member.id} />
    </>
  );
}
