import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { toggleGroup, postToGroup } from "./actions";

type Group = { id: string; name: string; about: string | null; members: number; joined: boolean };
type GroupPost = { id: string; group_id: string; group_name: string; author_name: string | null; body: string; created_at: string };

export default async function Groups({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["user", "admin", "super_admin"]),
    searchParams,
  ]);
  const [{ data: gData }, { data: fData }] = await Promise.all([
    db.rpc("list_groups"),
    db.rpc("group_feed", { p_limit: 100 }),
  ]);
  const groups = (gData as Group[]) ?? [];
  const feed = (fData as GroupPost[]) ?? [];
  const postsByGroup = new Map<string, GroupPost[]>();
  for (const p of feed) (postsByGroup.get(p.group_id) ?? postsByGroup.set(p.group_id, []).get(p.group_id)!).push(p);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Groups</h1>
          <p>Join interest and skill groups, then post and read discussions.</p>
        </div>
      </div>
      {status === "posted" && <div className="notice ok" role="status">Posted to the group.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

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
          {g.joined && (
            <div style={{ marginTop: "0.5rem", borderTop: "1px solid var(--ws-border,#e5e5e5)", paddingTop: "0.5rem" }}>
              {(postsByGroup.get(g.id) ?? []).slice(0, 10).map((p) => (
                <p key={p.id} style={{ fontSize: "0.85rem", margin: "0.3rem 0", whiteSpace: "pre-wrap" }}>
                  <strong>{p.author_name || "Member"}:</strong> {p.body}
                </p>
              ))}
              <form className="form inline" action={postToGroup} style={{ display: "flex", gap: "0.4rem", marginTop: "0.3rem" }}>
                <input type="hidden" name="group_id" value={g.id} />
                <input name="body" maxLength={4000} required placeholder="Post to this group…" style={{ flex: 1 }} />
                <SubmitButton pendingLabel="…">Post</SubmitButton>
              </form>
            </div>
          )}
        </section>
      )) : <section className="panel"><p>No groups yet.</p></section>}
    </>
  );
}
