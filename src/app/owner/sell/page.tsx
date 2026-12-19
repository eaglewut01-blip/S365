import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { nextMemberCode } from "@/lib/member-code";
import type { Package, Profile } from "@/types/database";
import { SellClient, type Customer } from "./SellClient";

export const metadata = { title: "ขาย | S365 Fitness" };

// One screen for a seller: pick or add the customer, sell a membership, PT
// hours or both, choose the trainer, and save.
export default async function SellPage() {
  const profile = await requireRole("owner", "staff");
  const supabase = await createClient();
  const branchId = profile.branch_id ?? "";

  const [customers, packages, team] = await Promise.all([
    fetchAll<Customer>((from, to) =>
      supabase
        .from("members")
        .select("id, name, phone, membership_expires_on, pt_remaining, pt_trainer_id, legacy_code")
        .eq("branch_id", branchId)
        .neq("status", "cancelled")
        .order("name")
        .order("id")
        .range(from, to)
    ),
    supabase.from("packages").select("*").eq("branch_id", branchId).eq("kind", "membership").eq("active", true).order("price"),
    supabase.from("profiles").select("*").eq("branch_id", branchId).in("role", ["owner", "staff", "trainer"]).order("full_name"),
  ]);

  // Packages failing is shown by the sale screen itself (missingTables).
  const errors = [customers.error && `รายชื่อลูกค้า: ${customers.error.message}`, team.error && `ทีมงาน: ${team.error.message}`].filter(Boolean);

  return (
    <>
      {/* Say so when customers could not be read: a missing name would look like a new customer. */}
      {errors.length > 0 && (
        <div className="max-w-3xl px-4 pt-4 sm:px-7 sm:pt-7">
          <div className="rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
            โหลดข้อมูลไม่ครบ ค้นหาลูกค้าเก่าอาจไม่เจอ อย่าเพิ่งเพิ่มลูกค้าซ้ำ ส่งข้อความนี้ให้ผู้ดูแลระบบ: {errors.join(" / ")}
          </div>
        </div>
      )}
      <SellClient
        nextCode={await nextMemberCode(supabase, branchId)}
        customers={customers.data}
        packages={(packages.data ?? []) as Package[]}
        team={((team.data ?? []) as Profile[]).filter((t) => !t.counter_only)}
        currentUserId={profile.counter_only ? "" : profile.id}
        branchId={branchId}
        missingTables={Boolean(packages.error)}
      />
    </>
  );
}
