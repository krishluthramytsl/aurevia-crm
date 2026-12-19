import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { InviteStaff } from "./invite-staff";
import { setRole, setActive } from "./actions";

type Row = {
  id: string;
  email: string;
  full_name: string | null;
  role: "super_admin" | "admin" | "user";
  active: boolean;
  created_at: string;
};
const ROLES = ["super_admin", "admin", "user"] as const;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["super_admin"]),
    searchParams,
  ]);
  const { data, error } = await db.rpc("admin_list_users");
  if (error) throw new Error("Could not load users");
  const rows = (data as Row[]) ?? [];

  return (
    <>
      <h1>Users &amp; Roles</h1>
      <p>Manage staff and candidate accounts. Roles and access are enforced in the database (RLS).</p>
      {status === "saved" && <div className="notice ok" role="status">Account updated.</div>}
      {status === "error" && <div className="notice err" role="alert">The change was rejected. A rule may prevent it (e.g. the last super admin, or your own account).</div>}

      <InviteStaff />

      <div className="panel scroll">
        <table>
          <thead>
            <tr><th>Account</th><th>Role</th><th>Status</th><th>Change role</th><th>Access</th></tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const self = u.id === profile.id;
              return (
                <tr key={u.id}>
                  <td>
                    <div>{u.full_name || "—"}</div>
                    <div style={{ color: "#8a8373", fontSize: "0.82rem" }}>{u.email}{self && " (you)"}</div>
                  </td>
                  <td><span className="pill qualified">{u.role.replace("_", " ")}</span></td>
                  <td><span className={`pill ${u.active ? "yes" : "no"}`}>{u.active ? "active" : "inactive"}</span></td>
                  <td>
                    <form className="form inline" action={setRole}>
                      <input type="hidden" name="id" value={u.id} />
                      <select name="role" defaultValue={u.role} disabled={self}>
                        {ROLES.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
                      </select>
                      <Button type="submit" disabled={self}>Set</Button>
                    </form>
                  </td>
                  <td>
                    <form action={setActive}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="active" value={u.active ? "false" : "true"} />
                      <Button className="ghost" type="submit" disabled={self}>
                        {u.active ? "Deactivate" : "Activate"}
                      </Button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p>No accounts found.</p>}
      </div>
    </>
  );
}
