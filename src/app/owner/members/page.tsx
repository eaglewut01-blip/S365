import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import type { Member } from "@/types/database";
import { MembersClient } from "./MembersClient";

export default async function MembersPage() {
  const profile = await requireRole("owner", "staff");
  const supabase = await createClient();

  const { data: members, error } = await fetchAll<Member>((from, to) =>
    supabase.from("members").select("*").eq("branch_id", profile.branch_id ?? "").order("name").order("id").range(from, to)
  );

  return (
    <>
      {/* Say so when the list could not be read, rather than looking empty or short. */}
      {error && (
        <div className="px-4 pt-4 sm:px-7 sm:pt-7">
          <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
            โหลดรายชื่อสมาชิกไม่ครบ รายการด้านล่างอาจขาดไป ส่งข้อความนี้ให้ผู้ดูแลระบบ: {error.message}
          </div>
        </div>
      )}
      <MembersClient members={members} isOwner={profile.role === "owner"} canExport={profile.role === "owner" || !profile.counter_only} />
    </>
  );
}
