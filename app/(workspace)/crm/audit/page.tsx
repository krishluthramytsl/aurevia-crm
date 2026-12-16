import Link from "next/link";
import { requireRole } from "@/lib/access";

type Row = {
  id: number;
  actor_email: string | null;
  action: string;
  record_id: string;
  created_at: string;
};
const PAGE = 25;

export default async function Audit({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin"]),
    searchParams,
  ]);
  const current = Math.max(1, Math.min(1000, Number.parseInt(query.page || "1", 10) || 1));
  const { data, error } = await db.rpc("admin_audit", { p_limit: PAGE + 1, p_offset: (current - 1) * PAGE });
  if (error) throw new Error("Could not load the audit log");
  const all = (data as Row[]) ?? [];
  const rows = all.slice(0, PAGE);

  return (
    <>
      <h1>Audit log</h1>
      <p>Every privileged action, newest first. Read-only.</p>
      <div className="panel scroll">
        <table>
          <thead>
            <tr><th>When</th><th>Actor</th><th>Action</th><th>Record</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.created_at).toLocaleString()}</td>
                <td>{r.actor_email || "system"}</td>
                <td><code>{r.action}</code></td>
                <td style={{ color: "#8a8373", fontSize: "0.8rem" }}>{r.record_id}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No audit events yet.</p>}
      </div>
      <nav style={{ display: "flex", gap: "1.5rem", marginTop: "1.2rem" }}>
        {current > 1 && <Link className="text-link" href={`/crm/audit?page=${current - 1}`}>← Previous</Link>}
        {all.length > PAGE && <Link className="text-link" href={`/crm/audit?page=${current + 1}`}>Next →</Link>}
      </nav>
    </>
  );
}
