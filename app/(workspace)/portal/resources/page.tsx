import Link from "next/link";
import { requireRole } from "@/lib/access";

const GUIDES = [
  { h: "Write a CV that gets read", p: "Lead with impact. One page per 10 years. Quantify results. Tailor to each role." },
  { h: "Ace the phone screen", p: "Have your pitch ready in 60 seconds. Know the company. Confirm logistics and next steps." },
  { h: "Negotiate your offer", p: "Know your market rate. Ask for the full package, not just base. Get it in writing." },
  { h: "Stay visible on the bench", p: "Keep your profile current, respond fast, and tell your recruiter your availability." },
];

const LINKS = [
  { label: "Help centre", href: "/help" },
  { label: "Interview prep", href: "/portal/interview-prep" },
  { label: "Profile strength", href: "/portal/profile-score" },
];

export default async function Resources() {
  await requireRole(["user"]);
  return (
    <>
      <h1>Career resources</h1>
      <p>Guides and tools to help you land your next role.</p>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Quick guides</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
          {GUIDES.map((g) => (
            <div key={g.h} style={{ border: "1px solid var(--ws-border, #eee)", borderRadius: 10, padding: "1rem" }}>
              <h3 style={{ marginTop: 0, fontSize: "1rem" }}>{g.h}</h3>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--ws-muted)" }}>{g.p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Tools</h2>
        <ul style={{ display: "flex", flexDirection: "column", gap: "0.4rem", margin: 0, paddingLeft: "1.2rem" }}>
          {LINKS.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
        </ul>
      </section>
    </>
  );
}
