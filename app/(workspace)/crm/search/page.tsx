import Link from "next/link";
import { requireRole } from "@/lib/access";

export default async function Search({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ db }, { q }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const term = (q ?? "").trim();
  const like = `%${term}%`;

  const [cand, clients, jobs] = term
    ? await Promise.all([
        db.from("candidates").select("id,name,email").ilike("name", like).limit(25),
        db.from("clients").select("id,name").ilike("name", like).limit(25),
        db.from("job_orders").select("id,title,status").ilike("title", like).limit(25),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const candRows = (cand.data as { id: string; name: string; email: string | null }[]) ?? [];
  const clientRows = (clients.data as { id: string; name: string }[]) ?? [];
  const jobRows = (jobs.data as { id: string; title: string; status: string }[]) ?? [];
  const total = candRows.length + clientRows.length + jobRows.length;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Search</h1>
          <p>Find candidates, clients and job orders.</p>
        </div>
      </div>

      <form method="get" className="panel" style={{ display: "flex", gap: "0.5rem" }}>
        <input name="q" defaultValue={term} placeholder="Search by name or title…" style={{ flex: 1 }} aria-label="Search" />
        <button type="submit" className="btn-primary">Search</button>
      </form>

      {term && <p style={{ color: "var(--ws-muted)" }}>{total} result(s) for “{term}”.</p>}

      {!!candRows.length && (
        <section className="panel scroll">
          <h2>Candidates</h2>
          <table>
            <thead><tr><th>Name</th><th>Email</th></tr></thead>
            <tbody>{candRows.map((c) => <tr key={c.id}><td><Link href="/crm/candidates">{c.name}</Link></td><td>{c.email || "—"}</td></tr>)}</tbody>
          </table>
        </section>
      )}
      {!!clientRows.length && (
        <section className="panel scroll">
          <h2>Clients</h2>
          <table>
            <thead><tr><th>Name</th></tr></thead>
            <tbody>{clientRows.map((c) => <tr key={c.id}><td><Link href="/crm/clients">{c.name}</Link></td></tr>)}</tbody>
          </table>
        </section>
      )}
      {!!jobRows.length && (
        <section className="panel scroll">
          <h2>Job orders</h2>
          <table>
            <thead><tr><th>Title</th><th>Status</th></tr></thead>
            <tbody>{jobRows.map((j) => <tr key={j.id}><td><Link href={`/crm/jobs/${j.id}`}>{j.title}</Link></td><td><span className={`pill ${j.status}`}>{j.status}</span></td></tr>)}</tbody>
          </table>
        </section>
      )}
      {term && total === 0 && <div className="panel"><p>No matches.</p></div>}
    </>
  );
}
