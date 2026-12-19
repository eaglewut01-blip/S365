import type { SupabaseClient } from "@supabase/supabase-js";

// What byId returns: a Map, so existing callers work unchanged, that also
// carries the first query error. Callers that read data for a page should show
// `.error` rather than letting missing names look like missing data.
export type ByIdResult<T> = Map<string, T> & { error: { message: string } | null };

// Rows of `table` for a list of ids, keyed by id.
//
// Used instead of embedding a related table in a select ("trainer:profiles(...)")
// where the database may hold more than one relationship between the two
// tables: PostgREST then refuses the whole query ("more than one relationship
// was found"), and the page shows nothing. A second query by id cannot be
// ambiguous. Ids are sent in chunks so the request address stays short.
export async function byId<T extends { id: string }>(supabase: SupabaseClient, table: string, columns: string, ids: (string | null | undefined)[]): Promise<ByIdResult<T>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const found = Object.assign(new Map<string, T>(), { error: null as { message: string } | null });
  for (let i = 0; i < unique.length; i += 100) {
    const { data, error } = await supabase.from(table).select(columns).in("id", unique.slice(i, i + 100));
    if (error) {
      console.error(`byId(${table}) failed:`, error.message);
      found.error ??= { message: `${table}: ${error.message}` };
      continue;
    }
    for (const row of (data ?? []) as unknown as T[]) found.set(row.id, row);
  }
  return found;
}

// Rows of `table` whose `column` is one of `values` (e.g. the bookings of a
// list of classes), read in chunks like byId and page by page past the 1,000
// row cap (the table must have an `id` column for a stable order). Returns
// the first error with whatever rows were read.
export async function byColumn<T>(supabase: SupabaseClient, table: string, columns: string, column: string, values: (string | null | undefined)[]): Promise<{ data: T[]; error: { message: string } | null }> {
  const unique = [...new Set(values.filter((v): v is string => Boolean(v)))];
  const rows: T[] = [];
  let firstError: { message: string } | null = null;
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    for (let from = 0; from < 50_000; from += 1000) {
      const { data, error } = await supabase.from(table).select(columns).in(column, chunk).order("id").range(from, from + 999);
      if (error) {
        console.error(`byColumn(${table}) failed:`, error.message);
        firstError ??= { message: `${table}: ${error.message}` };
        break;
      }
      rows.push(...((data ?? []) as unknown as T[]));
      if (!data || data.length < 1000) break;
    }
  }
  return { data: rows, error: firstError };
}
