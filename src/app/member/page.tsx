import { Clock } from "lucide-react";
import { requireRole } from "@/lib/session";
import { getCurrentMember } from "@/lib/member";
import { createClient } from "@/lib/supabase/server";
import { byId } from "@/lib/supabase/lookup";
import { StatTile } from "@/components/ui/StatTile";
import { Badge } from "@/components/ui/Badge";
import { dayLabelTh, todayDateLabelTh } from "@/lib/format";
import { expiryLabel, expiryState, formatDateTh } from "@/lib/dates";

export default async function MemberHomePage() {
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
  const { data: bookingsRaw, error: bookingsError } = await supabase.from("class_bookings").select("id, status, class_id").eq("member_id", member.id).eq("status", "booked");
  const bookingRows = (bookingsRaw ?? []) as { id: string; status: string; class_id: string }[];
  // Classes are read separately rather than embedded; see lib/supabase/lookup.ts.
  const classes = await byId<{ id: string; name: string; day_of_week: number; start_time: string }>(supabase, "classes", "id, name, day_of_week, start_time", bookingRows.map((b) => b.class_id));

  const { data: promoData, error: promoError } = await supabase.rpc("my_promotions");
  const promotions = (promoData ?? []) as { title: string; body: string }[];
  const expiry = expiryState(member.membership_expires_on);

  const bookings = bookingRows.map((b) => ({ id: b.id, status: b.status, class: classes.get(b.class_id) ?? null }));
  const errors = [bookingsError, classes.error, promoError].filter((e): e is NonNullable<typeof e> => Boolean(e));

  return (
    <div className="p-4 sm:p-7">
      <h1 className="m-0 font-heading text-2xl font-bold text-text-hi">สวัสดี, {member.name}</h1>
      <p className="mt-1.5 mb-6 font-body text-[13.5px] text-text-lo">{todayDateLabelTh()}</p>
      {/* Say so when something could not be read, rather than looking empty. */}
      {errors.length > 0 && (
        <div className="mb-4 rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
          โหลดข้อมูลบางส่วนไม่ได้ กรุณาลองใหม่ หรือแจ้งพนักงานหน้าเคาน์เตอร์: {errors.map((e) => e.message).join(" / ")}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-3.5">
        <StatTile label="แพ็กเกจ" value={member.plan} />
        <StatTile label="เข้าใช้ทั้งหมด" value={member.visit_count} sub={member.last_visit ? `ล่าสุด ${member.last_visit}` : undefined} />
        {member.pt_total > 0 && (
          <StatTile label="ชั่วโมง PT คงเหลือ" value={`${member.pt_remaining}/${member.pt_total}`} tone={member.pt_remaining <= 2 ? "amber" : "mint"} />
        )}
        <StatTile
          label="อายุสมาชิก"
          value={expiryLabel(member.membership_expires_on)}
          sub={member.membership_expires_on ? `ถึง ${formatDateTh(member.membership_expires_on)}` : undefined}
          tone={expiry.state === "expired" ? "coral" : expiry.state === "soon" ? "amber" : expiry.state === "ok" ? "mint" : undefined}
        />
      </div>

      {promotions.map((promo, i) => (
        <div key={i} className="mb-4 rounded-xl border border-volt bg-volt/10 p-[18px]">
          <div className="font-body text-[11px] font-semibold tracking-[0.2em] text-volt">โปรโมชั่นสำหรับคุณ</div>
          <div className="mt-1.5 font-body text-[16px] font-semibold text-text-hi">{promo.title}</div>
          {promo.body && <p className="mt-1.5 mb-0 whitespace-pre-line text-[13.5px] leading-relaxed text-text-lo">{promo.body}</p>}
        </div>
      ))}

      <div className="rounded-xl border border-border bg-panel p-[18px]">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="m-0 font-heading text-[15px] text-text-hi">คลาสที่จองไว้</h3>
          <Badge tone={member.status}>{member.status === "active" ? "สมาชิกใช้งานอยู่" : member.status === "frozen" ? "พักการใช้งาน" : "ยกเลิกแล้ว"}</Badge>
        </div>
        {bookings.map((b) => (
          <div key={b.id} className="flex items-center gap-2 border-t border-border py-2.5 text-[13.5px] text-text-hi">
            <Clock size={13} className="text-text-faint" />
            {b.class?.name} · {dayLabelTh(b.class?.day_of_week ?? 0)} {b.class?.start_time?.slice(0, 5)} น.
          </div>
        ))}
        {bookings.length === 0 && !bookingsError && (
          <div className="text-[13px] text-text-faint">ยังไม่มีคลาสที่จองไว้ — ไปที่หน้า &quot;จองคลาส&quot;</div>
        )}
      </div>
    </div>
  );
}
