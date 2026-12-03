import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "@/lib/supabase/fetch-all";

// The next free customer code in the gym's own series (SM followed by a
// number, as in the previous system): one more than the highest in use,
// counting removed members too so a code is never handed out twice.
export async function nextMemberCode(supabase: SupabaseClient, branchId: string): Promise<string> {
  const { data } = await fetchAll<{ id: string; legacy_code: string | null }>((from, to) =>
    supabase.from("members").select("id, legacy_code").eq("branch_id", branchId).ilike("legacy_code", "SM%").order("id").range(from, to)
  );
  let highest = 0;
  let width = 4;
  for (const row of data) {
    const m = /^SM(\d+)$/i.exec(row.legacy_code ?? "");
    if (m && Number(m[1]) > highest) {
      highest = Number(m[1]);
      width = Math.max(width, m[1].length);
    }
  }
  return `SM${String(highest + 1).padStart(width, "0")}`;
}
