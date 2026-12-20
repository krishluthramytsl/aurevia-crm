import { requireRole } from "@/lib/access";

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const { db } = await requireRole(["admin", "super_admin"]);
  const { data, error } = await db
    .from("job_orders")
    .select("title,status,created_at")
    .order("created_at", { ascending: false })
    .limit(10000);
  if (error) return new Response("export failed", { status: 500 });

  const rows = (data as Record<string, unknown>[]) ?? [];
  const cols = ["title", "status", "created_at"];
  const lines = [cols.join(",")];
  for (const r of rows) lines.push(cols.map((c) => csvCell(r[c])).join(","));
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="job-orders-${stamp}.csv"`,
    },
  });
}
