import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { setMyName } from "./actions";

export default async function MyProfile({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const { data: claims } = await db.auth.getClaims();
  const email = ((claims?.claims as Record<string, unknown> | undefined)?.email as string | undefined) ?? "—";
  const roleLabel = profile.role === "super_admin" ? "Super Admin" : "Admin";
  const empId = `EMP-${profile.id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const initials = (profile.full_name || "User").trim().slice(0, 1).toUpperCase();

  const rows = [
    { k: "Full name", v: profile.full_name || "—" },
    { k: "Email", v: email },
    { k: "Employee ID", v: empId },
    { k: "Role", v: roleLabel },
    { k: "Account status", v: profile.active ? "Active" : "Inactive" },
  ];

  return (
    <>
      <h1>My Profile</h1>
      <p>Your account details and workspace identity.</p>

      {status === "saved" && <div className="notice ok" role="status">Profile updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save your changes.</div>}

      <div className="panel ws-profile">
        <div className="ws-profile-head">
          <span className="av ws-av-lg">{initials}</span>
          <div>
            <h2 style={{ margin: 0 }}>{profile.full_name || "Team member"}</h2>
            <span className="role-chip ws-rolechip">{roleLabel}</span>
          </div>
        </div>
        <dl className="ws-deflist">
          {rows.map((r) => (
            <div key={r.k}>
              <dt>{r.k}</dt>
              <dd>{r.v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="panel">
        <h2>Edit name</h2>
        <form className="form" action={setMyName}>
          <label>
            Full name
            <input name="full_name" defaultValue={profile.full_name || ""} maxLength={120} placeholder="Your name" />
          </label>
          <div><Button type="submit">Save</Button></div>
        </form>
      </div>
    </>
  );
}
