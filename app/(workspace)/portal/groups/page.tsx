import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { toggleGroup } from "./actions";

type Group = { id: string; name: string; about: string | null; members: number; joined: boolean };

export default async function Groups() {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const { data } = await db.rpc("list_groups");
  const groups = (data as Group[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Groups</h1>
          <p>Join interest and skill groups to meet peers.</p>
        </div>
      </div>

      {groups.length ? groups.map((g) => (
        <section className="panel" key={g.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
            <div>
              <strong>{g.name}</strong>
              <span style={{ fontSize: "0.8rem", color: "var(--ws-muted)", marginLeft: "0.5rem" }}>{g.members} member(s)</span>
            </div>
            <form action={toggleGroup}>
              <input type="hidden" name="group_id" value={g.id} />
              <SubmitButton pendingLabel="…">{g.joined ? "Leave" : "Join"}</SubmitButton>
            </form>
          </div>
          {g.about && <p style={{ fontSize: "0.9rem" }}>{g.about}</p>}
        </section>
      )) : <section className="panel"><p>No groups yet.</p></section>}
    </>
  );
}
