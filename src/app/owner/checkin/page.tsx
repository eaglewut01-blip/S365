import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { startOfTodayBangkok } from "@/lib/dates";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { byId } from "@/lib/supabase/lookup";
import type { Member } from "@/types/database";
import { CheckInClient, type AttemptRow, type CheckinRow } from "./CheckInClient";
import type { LockerLoan } from "./LockerPanel";

export default async function CheckInPage() {
  const profile = await requireRole("owner", "staff");
  const supabase = await createClient();
  const branchId = profile.branch_id ?? "";

  const startOfDay = startOfTodayBangkok();

  const [membersRes, checkinsRes, attemptsRes, loans, branch] = await Promise.all([
    fetchAll<Member>((from, to) =>
      supabase.from("members").select("*").eq("branch_id", branchId).eq("status", "active").order("name").order("id").range(from, to)
    ),
    supabase
      .from("checkins")
      .select("id, checked_in_at, activity, member_id")
      .eq("branch_id", branchId)
      .gte("checked_in_at", startOfDay.toISOString())
      .order("checked_in_at", { ascending: false }),
    supabase
      .from("checkin_attempts")
      .select("id, created_at, reason, member_id")
      .eq("branch_id", branchId)
      .gte("created_at", startOfDay.toISOString())
      .order("created_at", { ascending: false }),
    supabase.from("locker_loans").select("id, zone, number, lent_at, member_id").eq("branch_id", branchId).is("returned_at", null).order("zone").order("number"),
    supabase.from("branches").select("*").eq("id", branchId).maybeSingle(),
  ]);

  const checkinRows = (checkinsRes.data ?? []) as { id: string; checked_in_at: string; activity: CheckinRow["activity"]; member_id: string }[];
  const attemptRows = (attemptsRes.data ?? []) as { id: string; created_at: string; reason: AttemptRow["reason"]; member_id: string }[];
  const loanRows = (loans.data ?? []) as { id: string; zone: "female" | "male"; number: number; lent_at: string; member_id: string | null }[];

  // Members are looked up separately rather than embedded; see lib/supabase/lookup.ts.
  const people = await byId<{ id: string; name: string; membership_expires_on: string | null; pt_total: number; pt_remaining: number }>(
    supabase,
    "members",
    "id, name, membership_expires_on, pt_total, pt_remaining",
    [...checkinRows, ...attemptRows, ...loanRows].map((r) => r.member_id)
  );
  const checkins: CheckinRow[] = checkinRows.map((c) => ({ id: c.id, checked_in_at: c.checked_in_at, activity: c.activity, member: people.get(c.member_id) ?? null }));
  const attempts: AttemptRow[] = attemptRows.map((a) => ({ id: a.id, created_at: a.created_at, reason: a.reason, member: people.get(a.member_id) ?? null }));
  const lockerLoans: LockerLoan[] = loanRows.map((l) => ({
    id: l.id,
    zone: l.zone,
    number: l.number,
    lentAt: l.lent_at,
    memberId: l.member_id ?? "",
    memberName: (l.member_id && people.get(l.member_id)?.name) || "-",
  }));
  // A locker read error means the lockers feature is not set up yet (shown by the locker panel).
  const errors = [
    membersRes.error && `สมาชิก: ${membersRes.error.message}`,
    checkinsRes.error && `เช็คอินวันนี้: ${checkinsRes.error.message}`,
    attemptsRes.error && `สแกนที่ไม่ผ่าน: ${attemptsRes.error.message}`,
    people.error && `ชื่อสมาชิก: ${people.error.message}`,
    branch.error && `สาขา: ${branch.error.message}`,
  ].filter(Boolean);
  const place = branch.data as { lockers_female?: number; lockers_male?: number } | null;

  return (
    <CheckInClient
      members={membersRes.data}
      checkins={checkins}
      attempts={attempts}
      lockers={{ loans: lockerLoans, counts: { female: place?.lockers_female ?? 0, male: place?.lockers_male ?? 0 }, notReady: Boolean(loans.error), isOwner: profile.role === "owner" }}
      loadError={errors.length > 0 ? errors.join(" / ") : undefined}
    />
  );
}
