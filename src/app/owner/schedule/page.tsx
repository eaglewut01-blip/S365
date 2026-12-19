import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { byColumn, byId } from "@/lib/supabase/lookup";
import type { ClassRow, Member } from "@/types/database";
import { ScheduleClient, type ClassWithBookings } from "./ScheduleClient";

export default async function SchedulePage() {
  const profile = await requireRole("owner", "staff");
  const supabase = await createClient();
  const branchId = profile.branch_id ?? "";

  const [classesRes, membersRes] = await Promise.all([
    supabase.from("classes").select("*").eq("branch_id", branchId).order("day_of_week").order("start_time"),
    fetchAll<Member>((from, to) => supabase.from("members").select("*").eq("branch_id", branchId).order("name").order("id").range(from, to)),
  ]);
  const classRows = (classesRes.data ?? []) as ClassRow[];

  // Trainers, bookings and booked members are read separately rather than
  // embedded; see lib/supabase/lookup.ts.
  const [trainers, bookings] = await Promise.all([
    byId<{ id: string; full_name: string }>(supabase, "profiles", "id, full_name", classRows.map((c) => c.trainer_id)),
    byColumn<{ id: string; class_id: string; member_id: string; status: "booked" | "waitlist"; created_at: string }>(
      supabase,
      "class_bookings",
      "id, class_id, member_id, status, created_at",
      "class_id",
      classRows.map((c) => c.id)
    ),
  ]);
  const members = membersRes.data;
  const memberNames = new Map(members.map((m) => [m.id, m.name]));
  const missing = bookings.data.filter((b) => !memberNames.has(b.member_id)).map((b) => b.member_id);
  const extra = await byId<{ id: string; name: string }>(supabase, "members", "id, name", missing);
  for (const m of extra.values()) memberNames.set(m.id, m.name);

  const sortedBookings = [...bookings.data].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const classes: ClassWithBookings[] = classRows.map((c) => ({
    ...c,
    trainer: (c.trainer_id && trainers.get(c.trainer_id)) || null,
    class_bookings: sortedBookings
      .filter((b) => b.class_id === c.id)
      .map((b) => ({ id: b.id, status: b.status, member: { id: b.member_id, name: memberNames.get(b.member_id) ?? "" } })),
  }));

  const errors = [classesRes.error, membersRes.error, trainers.error, bookings.error, extra.error].filter((e): e is { message: string } => Boolean(e));

  return (
    <>
      {/* Say so when the schedule could not be read, rather than looking empty. */}
      {errors.length > 0 && (
        <div className="px-4 pt-4 sm:px-7 sm:pt-7">
          <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
            โหลดตารางคลาสไม่ครบ ส่งข้อความนี้ให้ผู้ดูแลระบบ: {errors.map((e) => e.message).join(" / ")}
          </div>
        </div>
      )}
      <ScheduleClient classes={classes} members={members} />
    </>
  );
}
