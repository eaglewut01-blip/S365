import { notFound } from "next/navigation";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { nextMemberCode } from "@/lib/member-code";
import type { Member, MemberPurchase, Package, Profile } from "@/types/database";
import { MemberDetailClient, type PtVisit } from "./MemberDetailClient";

export const metadata = { title: "ข้อมูลสมาชิก | S365 Fitness" };

export default async function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await requireRole("owner", "staff");
  const supabase = await createClient();
  const branchId = profile.branch_id ?? "";

  const { data: member, error: memberError } = await supabase.from("members").select("*").eq("id", id).maybeSingle<Member>();
  // A failed read is not a missing member: say what went wrong instead of 404.
  if (memberError) {
    return (
      <div className="p-4 sm:p-7">
        <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
          โหลดข้อมูลสมาชิกไม่ได้ ลองใหม่อีกครั้ง หรือส่งข้อความนี้ให้ผู้ดูแลระบบ: {memberError.message}
        </div>
      </div>
    );
  }
  if (!member) notFound();

  const [purchases, packages, team, sessions] = await Promise.all([
    supabase.from("member_purchases").select("*").eq("member_id", id).order("purchased_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("packages").select("*").eq("branch_id", branchId).eq("active", true).order("kind").order("price"),
    supabase.from("profiles").select("*").eq("branch_id", branchId).in("role", ["owner", "staff", "trainer", "left"]).order("full_name"),
    supabase.from("pt_sessions").select("*").eq("member_id", id).order("session_date", { ascending: false }).order("logged_at", { ascending: false }).limit(500),
  ]);

  // A purchases error is shown by the detail screen itself (missingTables).
  const errors = [packages.error && `แพ็กเกจ: ${packages.error.message}`, team.error && `ทีมงาน: ${team.error.message}`, sessions.error && `เซสชัน PT: ${sessions.error.message}`].filter(Boolean);

  return (
    <>
      {errors.length > 0 && (
        <div className="max-w-4xl px-4 pt-4 sm:px-7 sm:pt-7">
          <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
            โหลดข้อมูลบางส่วนไม่ได้ ส่งข้อความนี้ให้ผู้ดูแลระบบ: {errors.join(" / ")}
          </div>
        </div>
      )}
      <MemberDetailClient
        member={member}
        purchases={(purchases.data ?? []) as MemberPurchase[]}
        packages={(packages.data ?? []) as Package[]}
        team={((team.data ?? []) as Profile[]).filter((t) => !t.counter_only)}
        currentUserId={profile.counter_only ? "" : profile.id}
        nextCode={member.legacy_code ? "" : await nextMemberCode(supabase, branchId)}
        sessions={((sessions.data ?? []) as PtVisit[]).filter((s) => s.status === "approved")}
        isOwner={profile.role === "owner"}
        missingTables={Boolean(purchases.error)}
      />
    </>
  );
}
