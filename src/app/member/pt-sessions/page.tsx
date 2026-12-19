import { requireRole } from "@/lib/session";
import { getCurrentMember } from "@/lib/member";
import { createClient } from "@/lib/supabase/server";
import { MemberPtSessionsClient, type MemberPtSession } from "./MemberPtSessionsClient";

export default async function MemberPtSessionsPage() {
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
  const { data: sessions, error } = await supabase
    .from("pt_sessions")
    .select("*")
    .eq("member_id", member.id)
    .order("logged_at", { ascending: false });

  return (
    <>
      {/* Say so when the list could not be read, rather than looking empty. */}
      {error && (
        <div className="px-7 pt-7">
          <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
            โหลดประวัติการเทรนไม่ได้ กรุณาลองใหม่ หรือแจ้งพนักงานหน้าเคาน์เตอร์: {error.message}
          </div>
        </div>
      )}
      <MemberPtSessionsClient sessions={(sessions ?? []) as unknown as MemberPtSession[]} ptTotal={member.pt_total} ptRemaining={member.pt_remaining} />
    </>
  );
}
