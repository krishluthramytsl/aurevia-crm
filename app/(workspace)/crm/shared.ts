import "server-only";

export type CountResult = { count: number | null; error: unknown };

// Resolve a Supabase head+count query to a number, degrading to 0 on any error
// (e.g. an optional table from a migration that has not been run yet).
export async function tally(q: PromiseLike<CountResult>): Promise<number> {
  try {
    const { count, error } = await q;
    return error ? 0 : count ?? 0;
  } catch {
    return 0;
  }
}

export function money(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(n)));
}

// Build 6 month buckets (oldest first) from a list of ISO timestamps.
export function monthBuckets(dates: string[], months = 6): { label: string; count: number }[] {
  const now = new Date();
  const buckets: { key: string; label: string; count: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleString([], { month: "short" }),
      count: 0,
    });
  }
  const index = new Map(buckets.map((b, i) => [b.key, i]));
  for (const iso of dates) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) continue;
    const i = index.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (i !== undefined) buckets[i].count += 1;
  }
  return buckets.map((b) => ({ label: b.label, count: b.count }));
}
