"use server";

import { createClient } from "@/lib/supabase/server";
import { byId } from "@/lib/supabase/lookup";
import { getCurrentProfile, isStaffRole } from "@/lib/session";
import type { VisitActivity } from "@/types/database";

export type DoorEvent = {
  id: string;
  at: string;
  // "pt": a client signed for a PT hour on their trainer's phone.
  type: "checkin" | "blocked" | "pt";
  memberId: string;
  name: string;
  activity: VisitActivity | null;
  expiresOn: string | null;
  ptTotal?: number;
  ptLeft?: number;
  reason: "expired" | "frozen" | "no_package" | null;
  trainer?: string;
};

// What happened at the door since `since`: check-ins and scans that were
// turned away. Polled by the back office so staff see each scan as it happens.
export async function doorEventsSince(since: string): Promise<DoorEvent[]> {
  const profile = await getCurrentProfile();
  if (!profile || !isStaffRole(profile.role) || !profile.branch_id) return [];

  // Never look back further than 15 minutes, whatever the browser asks for.
  const floor = Date.now() - 15 * 60 * 1000;
  const asked = Date.parse(since);
  const from = new Date(Number.isFinite(asked) ? Math.max(asked, floor) : floor).toISOString();

  const supabase = await createClient();
  const [checkins, attempts, signed] = await Promise.all([
    supabase
      .from("checkins")
      .select("id, checked_in_at, activity, member_id")
      .eq("branch_id", profile.branch_id)
      .gt("checked_in_at", from)
      .order("checked_in_at")
      .limit(20),
    supabase
      .from("checkin_attempts")
      .select("id, created_at, reason, member_id")
      .eq("branch_id", profile.branch_id)
      .gt("created_at", from)
      .order("created_at")
      .limit(20),
    supabase
      .from("pt_sessions")
      .select("id, logged_at, member_id, trainer_id")
      .eq("branch_id", profile.branch_id)
      .eq("status", "approved")
      .not("signature", "is", null)
      .gt("logged_at", from)
      .order("logged_at")
      .limit(20),
  ]);

  const checkinRows = (checkins.data ?? []) as { id: string; checked_in_at: string; activity: VisitActivity | null; member_id: string }[];
  const attemptRows = (attempts.data ?? []) as { id: string; created_at: string; reason: DoorEvent["reason"]; member_id: string }[];
  const signedRows = (signed.data ?? []) as { id: string; logged_at: string; member_id: string; trainer_id: string }[];

  // Members and trainers are looked up separately rather than embedded; see lib/supabase/lookup.ts.
  const [members, trainers] = await Promise.all([
    byId<{ id: string; name: string; membership_expires_on: string | null; pt_total: number; pt_remaining: number }>(
      supabase,
      "members",
      "id, name, membership_expires_on, pt_total, pt_remaining",
      [...checkinRows, ...attemptRows, ...signedRows].map((r) => r.member_id)
    ),
    byId<{ id: string; full_name: string }>(supabase, "profiles", "id, full_name", signedRows.map((r) => r.trainer_id)),
  ]);

  // This is polled and its callers expect a list, so a failed read is logged
  // on the server rather than returned.
  for (const [what, error] of [["checkins", checkins.error], ["checkin_attempts", attempts.error], ["pt_sessions", signed.error], ["members", members.error], ["profiles", trainers.error]] as const) {
    if (error) console.error(`doorEventsSince: ${what} failed:`, error.message);
  }

  const events: DoorEvent[] = [];
  for (const row of checkinRows) {
    const member = members.get(row.member_id);
    if (!member) continue;
    events.push({ id: `c-${row.id}`, at: row.checked_in_at, type: "checkin", memberId: member.id, name: member.name, activity: row.activity, expiresOn: member.membership_expires_on, ptTotal: member.pt_total, ptLeft: member.pt_remaining, reason: null });
  }
  for (const row of attemptRows) {
    const member = members.get(row.member_id);
    if (!member) continue;
    events.push({ id: `a-${row.id}`, at: row.created_at, type: "blocked", memberId: member.id, name: member.name, activity: null, expiresOn: member.membership_expires_on, ptTotal: member.pt_total, ptLeft: member.pt_remaining, reason: row.reason });
  }
  for (const row of signedRows) {
    const client = members.get(row.member_id);
    if (!client) continue;
    events.push({ id: `p-${row.id}`, at: row.logged_at, type: "pt", memberId: client.id, name: client.name, activity: null, expiresOn: null, reason: null, trainer: trainers.get(row.trainer_id)?.full_name ?? "", ptLeft: client.pt_remaining });
  }
  return events.sort((a, b) => a.at.localeCompare(b.at));
}
