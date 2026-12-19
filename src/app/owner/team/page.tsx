import { requireRole } from "@/lib/session";
import { adminKeyProblem, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { loginNameOf } from "@/lib/staff-login";
import type { Profile } from "@/types/database";
import { TeamClient } from "./TeamClient";

export const metadata = { title: "ทีมงาน | S365 Fitness" };

export default async function TeamPage() {
  const owner = await requireRole("owner");
  const supabase = await createClient();

  const { data: team, error: teamError } = await supabase
    .from("profiles")
    .select("*")
    .eq("branch_id", owner.branch_id ?? "")
    .in("role", ["staff", "trainer"])
    .order("full_name");

  // What each person signs in with. Only the owner sees this page.
  const logins: Record<string, string> = {};
  const adminProblem = await adminKeyProblem();
  let loginsError: { message: string } | null = null;
  if (!adminProblem) {
    const { data, error } = await createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1000 });
    loginsError = error;
    for (const user of data?.users ?? []) logins[user.id] = loginNameOf(user.email);
  }

  const { data: gone, error: goneError } = await supabase.from("profiles").select("*").eq("branch_id", owner.branch_id ?? "").eq("role", "left").order("full_name");

  const { data: waiting, error: waitingError } = await supabase
    .from("profiles")
    .select("*")
    .eq("branch_id", owner.branch_id ?? "")
    .eq("role", "pending")
    .order("created_at");

  const errors = [
    teamError && `ทีมงาน: ${teamError.message}`,
    waitingError && `รออนุมัติ: ${waitingError.message}`,
    goneError && `ลาออกแล้ว: ${goneError.message}`,
    loginsError && `ชื่อเข้าระบบ: ${loginsError.message}`,
  ].filter(Boolean);

  return (
    <>
      {/* Say so when the team could not be read, rather than looking empty. */}
      {errors.length > 0 && (
        <div className="px-4 pt-4 sm:px-7 sm:pt-7">
          <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
            โหลดข้อมูลทีมงานไม่ครบ ส่งข้อความนี้ให้ผู้ดูแลระบบ: {errors.join(" / ")}
          </div>
        </div>
      )}
      <TeamClient team={(team ?? []) as Profile[]} waiting={(waiting ?? []) as Profile[]} gone={(gone ?? []) as Profile[]} logins={logins} adminProblem={adminProblem} />
    </>
  );
}
