import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { nextMemberCode } from "@/lib/member-code";
import type { Package, Profile } from "@/types/database";
import { SellClient, type Customer } from "@/app/owner/sell/SellClient";

export const metadata = { title: "ขาย | S365 Fitness" };

// Trainers sell too. Same sale screen as the sales team, with the seller
// fixed to the trainer who is signed in. Trainers sell only the owner's
// packages: price, hours and length come from the package (packageOnly),
// and recordSale checks the same on the server.
export default async function TrainerSellPage() {
  const profile = await requireRole("trainer");
  const supabase = await createClient();
  const branchId = profile.branch_id ?? "";

  const [customers, packages, team] = await Promise.all([
    fetchAll<Customer>((from, to) =>
      supabase.from("members").select("id, name, phone, membership_expires_on, pt_remaining, pt_trainer_id, legacy_code").eq("branch_id", branchId).neq("status", "cancelled").order("name").order("id").range(from, to)
    ),
    supabase.from("packages").select("*").eq("branch_id", branchId).eq("active", true).order("price"),
    supabase.from("profiles").select("*").eq("branch_id", branchId).in("role", ["owner", "staff", "trainer"]).order("full_name"),
  ]);

  const allPackages = (packages.data ?? []) as Package[];

  // Until the database lets trainers see their team, at least offer themselves.
  const people: Pick<Profile, "id" | "full_name" | "role">[] = ((team.data ?? []) as Profile[]).filter((t) => !t.counter_only);
  const withSelf = people.some((p) => p.id === profile.id) ? people : [...people, { id: profile.id, full_name: profile.full_name, role: profile.role }];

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
        packages={allPackages.filter((p) => p.kind === "membership")}
        ptPackages={allPackages.filter((p) => p.kind === "pt" && Number(p.sessions) > 0)}
        team={withSelf}
        currentUserId={profile.id}
        branchId={branchId}
        missingTables={Boolean(packages.error)}
        sellerLocked
        packageOnly
      />
    </>
  );
}
