import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";
import { Building, IdCard, Settings as SettingsIcon } from "@/components/crm/icons";
import { toggleService } from "./actions";

type ServiceRow = { slug: string; title: string; published: boolean };
type UserRow = {
  id: string;
  email: string;
  full_name: string | null;
  role: "super_admin" | "admin" | "user";
  active: boolean;
};

const TABS = [
  { key: "company", label: "Company" },
  { key: "services", label: "Service Catalog" },
  { key: "team", label: "Team" },
] as const;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string }>;
}) {
  const [{ db }, query] = await Promise.all([
    requireRole(["super_admin"]),
    searchParams,
  ]);
  const tab = (TABS as readonly { key: string }[]).some((t) => t.key === query.tab) ? query.tab! : "company";

  // Load per-tab data, degrading to empty on a missing table.
  let services: ServiceRow[] = [];
  let team: UserRow[] = [];
  if (tab === "services") {
    const { data } = await db.from("services").select("slug,title,published").order("title");
    services = (data as ServiceRow[]) ?? [];
  } else if (tab === "team") {
    const { data } = await db.rpc("admin_list_users");
    team = (data as UserRow[]) ?? [];
  }

  const company = [
    { l: "Company name", v: site.name },
    { l: "Email", v: site.email },
    { l: "Phone", v: site.phone },
    { l: "Location", v: site.location },
    { l: "Tagline", v: site.tagline },
  ];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Settings</h1>
          <p>Workspace configuration for super admins.</p>
        </div>
      </div>

      <div className="seg">
        {TABS.map((t) => (
          <Link key={t.key} href={`/crm/settings?tab=${t.key}`} className={tab === t.key ? "active" : ""}>
            {t.label}
          </Link>
        ))}
      </div>

      {query.status === "saved" && <div className="notice ok" role="status">Change saved.</div>}
      {query.status === "error" && <div className="notice err" role="alert">The change could not be saved.</div>}

      {tab === "company" && (
        <div className="panel">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
            <span className="ic"><Building /></span>
            <h2 style={{ margin: 0 }}>Company details</h2>
          </div>
          <p>Brand details shown across the public site. Managed in source (<code>lib/site.ts</code>).</p>
          <dl className="ws-deflist">
            {company.map((c) => (
              <div key={c.l}>
                <dt>{c.l}</dt>
                <dd>{c.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {tab === "services" && (
        <div className="panel">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
            <span className="ic"><SettingsIcon /></span>
            <h2 style={{ margin: 0 }}>Service catalog</h2>
          </div>
          <p>Toggle which services are live on the public site. Full editing on the <Link href="/crm/content">Content</Link> page.</p>
          {services.length ? (
            <table>
              <thead>
                <tr><th>Service</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s.slug}>
                    <td>{s.title}</td>
                    <td><span className={`pill ${s.published ? "yes" : "no"}`}>{s.published ? "published" : "draft"}</span></td>
                    <td>
                      <form className="form inline" action={toggleService}>
                        <input type="hidden" name="slug" value={s.slug} />
                        <input type="hidden" name="published" value={s.published ? "false" : "true"} />
                        <Button type="submit" className="ghost">{s.published ? "Unpublish" : "Publish"}</Button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No services found. Add them on the <Link href="/crm/content">Content</Link> page.</p>
          )}
        </div>
      )}

      {tab === "team" && (
        <div className="panel">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
            <span className="ic"><IdCard /></span>
            <h2 style={{ margin: 0 }}>Team</h2>
          </div>
          <p>Staff and candidate accounts. Edit roles and access on the <Link href="/crm/users">Users &amp; Roles</Link> page.</p>
          {team.length ? (
            <table>
              <thead>
                <tr><th>Account</th><th>Role</th><th>Status</th></tr>
              </thead>
              <tbody>
                {team.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div>{u.full_name || "—"}</div>
                      <div style={{ color: "#8a8373", fontSize: "0.82rem" }}>{u.email}</div>
                    </td>
                    <td><span className="pill qualified">{u.role.replace("_", " ")}</span></td>
                    <td><span className={`pill ${u.active ? "yes" : "no"}`}>{u.active ? "active" : "inactive"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No accounts found.</p>
          )}
          <p style={{ marginTop: "1rem" }}>
            Related admin pages:{" "}
            <Link href="/crm/users">Users &amp; Roles</Link> ·{" "}
            <Link href="/crm/content">Content</Link> ·{" "}
            <Link href="/crm/audit">Audit log</Link>
          </p>
        </div>
      )}
    </>
  );
}
