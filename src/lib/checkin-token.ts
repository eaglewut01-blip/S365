import "server-only";
import { createClient } from "@/lib/supabase/server";

export type CheckinToken = { token: string | null; resetAt: string | null; resetBy: string | null; error?: string };

// The QR secret for the signed-in team member's branch. Since the database
// update of Dec 2026 it is kept in branch_secrets and read through
// get_checkin_token(); before that update it is still on branches.
export async function readCheckinToken(branchId: string): Promise<CheckinToken> {
  const supabase = await createClient();
  const viaRpc = await supabase.rpc("get_checkin_token");
  if (!viaRpc.error) {
    const row = (viaRpc.data ?? {}) as { token?: string | null; reset_at?: string | null; reset_by?: string | null };
    return { token: row.token ?? null, resetAt: row.reset_at ?? null, resetBy: row.reset_by ?? null };
  }
  // PGRST202: the function is not there yet, so the database update has not been run.
  if (viaRpc.error.code !== "PGRST202") return { token: null, resetAt: null, resetBy: null, error: viaRpc.error.message };
  const { data, error } = await supabase.from("branches").select("checkin_token").eq("id", branchId).maybeSingle();
  if (error) return { token: null, resetAt: null, resetBy: null, error: error.message };
  return { token: (data?.checkin_token as string | null | undefined) ?? null, resetAt: null, resetBy: null };
}
