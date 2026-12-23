import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createGroup } from "./actions";

type Group = { id: string; name: string; about: string | null; members: number };

export default async function CrmGroups({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db.rpc("list_groups");
  const groups = (data as Group[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Groups</h1>
          <p>Create interest/skill groups for members to join.</p>
        </div>
      </div>
      {status === "created" && <div className="notice ok" role="status">Group created.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New group</h2>
        <form className="form" action={createGroup}>
          <label>Name<input name="name" required maxLength={160} /></label>
          <label>About<textarea name="about" rows={2} maxLength={4000} /></label>
          <div><SubmitButton pendingLabel="Creating…">Create group</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Groups ({groups.length})</h2>
        {groups.length ? (
          <table>
            <thead><tr><th>Name</th><th>Members</th></tr></thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.id}><td>{g.name}</td><td>{g.members}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p>No groups yet.</p>}
      </section>
    </>
  );
}
