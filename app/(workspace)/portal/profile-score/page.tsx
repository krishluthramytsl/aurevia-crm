import Link from "next/link";
import { requireRole } from "@/lib/access";

export default async function ProfileScore() {
  const { db, profile } = await requireRole(["user"]);

  const [docs, enrolls] = await Promise.all([
    db.from("candidate_documents").select("*", { count: "exact", head: true }),
    db.from("enrollments").select("*", { count: "exact", head: true }),
  ]);
  const docCount = docs.count ?? 0;
  const enrollCount = enrolls.count ?? 0;

  const checks = [
    { label: "Account created", done: true },
    { label: "Name added", done: !!(profile.full_name && profile.full_name.trim()) },
    { label: "At least one document uploaded", done: docCount > 0, href: "/portal/documents" },
    { label: "Enrolled in a service", done: enrollCount > 0, href: "/portal" },
  ];
  const done = checks.filter((c) => c.done).length;
  const pct = Math.round((done / checks.length) * 100);

  return (
    <>
      <h1>Profile strength</h1>
      <p>A complete profile gets noticed faster. Finish the steps below.</p>

      <section className="panel">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ fontSize: "2.4rem", fontWeight: 700 }}>{pct}%</div>
          <div style={{ flex: 1, minWidth: 200, height: 12, background: "var(--ws-border, #eee)", borderRadius: 6, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "var(--accent, #2b59ff)" }} />
          </div>
        </div>
        <ul style={{ listStyle: "none", margin: "1rem 0 0", padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {checks.map((c) => (
            <li key={c.label} style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <span aria-hidden style={{ color: c.done ? "var(--accent, #2b59ff)" : "var(--ws-muted, #999)" }}>{c.done ? "✓" : "○"}</span>
              <span style={{ opacity: c.done ? 0.7 : 1 }}>
                {c.done || !c.href ? c.label : <Link href={c.href}>{c.label}</Link>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
