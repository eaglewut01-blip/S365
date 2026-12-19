import { Clock, Users } from "lucide-react";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/Badge";
import { dayLabelTh, todayDateLabelTh } from "@/lib/format";
import { weekdayBangkok } from "@/lib/dates";
import { byColumn, byId } from "@/lib/supabase/lookup";
import type { ClassRow } from "@/types/database";

export default async function TrainerHomePage() {
  const trainer = await requireRole("trainer");
  const supabase = await createClient();

  const { data, error } = await supabase.from("classes").select("*").eq("trainer_id", trainer.id).order("day_of_week").order("start_time");
  const classRows = (data ?? []) as ClassRow[];

  // Bookings and member names are read separately rather than embedded; see lib/supabase/lookup.ts.
  const bookings = await byColumn<{ id: string; class_id: string; member_id: string; status: string; created_at: string }>(
    supabase,
    "class_bookings",
    "id, class_id, member_id, status, created_at",
    "class_id",
    classRows.map((c) => c.id)
  );
  const members = await byId<{ id: string; name: string }>(supabase, "members", "id, name", bookings.data.map((b) => b.member_id));
  const sortedBookings = [...bookings.data].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const classes = classRows.map((c) => ({
    ...c,
    booked: sortedBookings.filter((b) => b.class_id === c.id && b.status === "booked").map((b) => ({ id: b.id, name: members.get(b.member_id)?.name ?? "" })),
  }));
  const errors = [error, bookings.error, members.error].filter((e): e is { message: string } => Boolean(e));

  // The gym's weekday, not the server's (which runs on UTC).
  const todayDow = weekdayBangkok();

  return (
    <div className="p-7">
      <h1 className="m-0 font-heading text-2xl font-bold text-text-hi">ตารางของฉัน</h1>
      <p className="mt-1.5 mb-6 font-body text-[13.5px] text-text-lo">{todayDateLabelTh()}</p>
      {/* Say so when the schedule could not be read, rather than looking empty. */}
      {errors.length > 0 && (
        <div className="mb-4 rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
          โหลดตารางไม่ได้ ส่งข้อความนี้ให้ผู้ดูแลระบบ: {errors.map((e) => e.message).join(" / ")}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {classes.map((cl) => {
          const booked = cl.booked;
          const isToday = cl.day_of_week === todayDow;
          return (
            <div key={cl.id} className="rounded-xl border border-border bg-panel p-[18px]">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-heading text-[15.5px] font-bold text-text-hi">{cl.name}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[12.5px] text-text-faint">
                    <Clock size={12} /> {dayLabelTh(cl.day_of_week)} · {cl.start_time?.slice(0, 5)} น.
                  </div>
                </div>
                {isToday && <Badge tone="active">วันนี้</Badge>}
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-text-faint">
                <Users size={12} /> {booked.length}/{cl.capacity} คน
              </div>
              <div className="mt-2.5 border-t border-border pt-2.5">
                {booked.map((b) => (
                  <div key={b.id} className="py-1 text-[13px] text-text-hi">
                    {b.name}
                  </div>
                ))}
                {booked.length === 0 && <div className="text-[13px] text-text-faint">ยังไม่มีคนจอง</div>}
              </div>
            </div>
          );
        })}
        {classes.length === 0 && !error && (
          <div className="col-span-2 rounded-xl border border-border bg-panel p-6 text-center text-[13.5px] text-text-faint">
            ยังไม่มีคลาสที่มอบหมายให้คุณ
          </div>
        )}
      </div>
    </div>
  );
}
