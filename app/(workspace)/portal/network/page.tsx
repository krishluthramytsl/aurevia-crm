import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestConnection, respondConnection, toggleFollow } from "./actions";

type Conn = { id: string; other_id: string; other_name: string | null; status: string; incoming: boolean };
type Person = { id: string; full_name: string | null };

export default async function Network({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["user", "admin", "super_admin"]),
    searchParams,
  ]);
  const [{ data: cData }, { data: pData }, { data: kData }, { data: fData }] = await Promise.all([
    db.rpc("network_connections"),
    db.rpc("discoverable_people"),
    db.rpc("people_you_may_know", { p_limit: 20 }),
    db.rpc("my_following"),
  ]);
  const conns = (cData as Conn[]) ?? [];
  const people = (pData as Person[]) ?? [];
  const pymk = (kData as (Person & { mutuals: number })[]) ?? [];
  const following = (fData as Person[]) ?? [];
  const followingIds = new Set(following.map((f) => f.id));

  const incoming = conns.filter((c) => c.incoming && c.status === "pending");
  const outgoing = conns.filter((c) => !c.incoming && c.status === "pending");
  const accepted = conns.filter((c) => c.status === "accepted");

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>My network</h1>
          <p>Connect with other members. Requests you accept become connections.</p>
        </div>
      </div>
      {status === "sent" && <div className="notice ok" role="status">Request sent.</div>}
      {status === "done" && <div className="notice ok" role="status">Updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Requests ({incoming.length})</h2>
        {incoming.length ? incoming.map((c) => (
          <div key={c.id} style={{ display: "flex", gap: "0.4rem", alignItems: "center", padding: "0.3rem 0", flexWrap: "wrap" }}>
            <strong style={{ minWidth: "10rem" }}>{c.other_name || "Member"}</strong>
            {(["accept", "decline", "block"] as const).map((a) => (
              <form action={respondConnection} key={a}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="action" value={a} />
                <SubmitButton pendingLabel="…">{a}</SubmitButton>
              </form>
            ))}
          </div>
        )) : <p>No pending requests.</p>}
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Connections ({accepted.length})</h2>
        {accepted.length ? (
          <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
            {accepted.map((c) => <li key={c.id}>{c.other_name || "Member"}</li>)}
          </ul>
        ) : <p>No connections yet.</p>}
        {outgoing.length > 0 && <p style={{ fontSize: "0.85rem", color: "var(--ws-muted)" }}>{outgoing.length} request(s) awaiting a reply.</p>}
      </section>

      {pymk.length > 0 && (
        <section className="panel scroll">
          <h2>People you may know ({pymk.length})</h2>
          {pymk.map((p) => (
            <div key={p.id} style={{ display: "flex", gap: "0.5rem", alignItems: "center", padding: "0.3rem 0" }}>
              <span style={{ flex: 1 }}>{p.full_name || "Member"} <span style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>· {p.mutuals} mutual</span></span>
              <form action={requestConnection}>
                <input type="hidden" name="addressee" value={p.id} />
                <SubmitButton pendingLabel="…">Connect</SubmitButton>
              </form>
            </div>
          ))}
        </section>
      )}

      {following.length > 0 && (
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Following ({following.length})</h2>
          <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
            {following.map((f) => <li key={f.id}>{f.full_name || "Member"}</li>)}
          </ul>
        </section>
      )}

      <section className="panel scroll">
        <h2>Discover people ({people.length})</h2>
        {people.length ? people.map((p) => (
          <div key={p.id} style={{ display: "flex", gap: "0.5rem", alignItems: "center", padding: "0.3rem 0" }}>
            <span style={{ flex: 1 }}>{p.full_name || "Member"}</span>
            <form action={toggleFollow}>
              <input type="hidden" name="followee" value={p.id} />
              <SubmitButton pendingLabel="…">{followingIds.has(p.id) ? "Unfollow" : "Follow"}</SubmitButton>
            </form>
            <form action={requestConnection}>
              <input type="hidden" name="addressee" value={p.id} />
              <SubmitButton pendingLabel="…">Connect</SubmitButton>
            </form>
          </div>
        )) : <p>No one to suggest right now.</p>}
      </section>
    </>
  );
}
