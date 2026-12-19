import { requireRole } from "@/lib/access";

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const { db } = await requireRole(["admin", "super_admin"]);
  const { data, error } = await db
    .from("candidates")
    .select("name,email,status,created_at")
    .order("created_at", { ascending: false })
    .limit(10000);
  if (error) return new Response("export failed", { status: 500 });

  const rows = (data as Record<string, unknown>[]) ?? [];
  const cols = ["name", "email", "status", "created_at"];
  const lines = [cols.join(",")];
  for (const r of rows) lines.push(cols.map((c) => csvCell(r[c])).join(","));
  const body = lines.join("\n");

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="candidates-${stamp}.csv"`,
    },
  });
}
