import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { addContact, addClientNote } from "../actions";

const CLIENT_PILL: Record<string, string> = {
  active: "active",
  prospect: "new",
  inactive: "closed",
};
const JOB_PILL: Record<string, string> = {
  open: "qualified",
  on_hold: "contacted",
  filled: "completed",
  closed: "closed",
};

export default async function ClientDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { id }, query] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    params,
    searchParams,
  ]);

  const { data: client } = await db
    .from("clients")
    .select("id,name,industry,website,status,location,notes,owner,created_at")
    .eq("id", id)
    .maybeSingle();

  if (!client) {
    return (
      <>
        <div className="ws-head">
          <div>
            <h1>Client not found</h1>
            <p>This account may have been removed, or the staffing module is not set up yet.</p>
          </div>
          <Button asChild className="ghost"><Link href="/crm/clients">← Back to Clients</Link></Button>
        </div>
      </>
    );
  }

  const [contactsRes, jobsRes, activityRes] = await Promise.all([
    db.from("client_contacts").select("id,name,title,email,phone,is_primary").eq("client_id", id).order("is_primary", { ascending: false }).order("created_at", { ascending: false }),
    db.from("job_orders").select("id,title,location,status,openings").eq("client_id", id).order("created_at", { ascending: false }),
    db.from("activities").select("id,kind,body,created_at").eq("entity_type", "client").eq("entity_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  const contacts = contactsRes.error ? [] : contactsRes.data ?? [];
  const jobs = jobsRes.error ? [] : jobsRes.data ?? [];
  const activity = activityRes.error ? [] : activityRes.data ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{client.name}</h1>
          <p>
            <span className={`pill ${CLIENT_PILL[client.status] || "new"}`}>{client.status}</span>
            {client.industry ? ` · ${client.industry}` : ""}
            {client.location ? ` · ${client.location}` : ""}
            {client.website ? <> · <a className="text-link" href={client.website} target="_blank" rel="noreferrer">Website</a></> : null}
          </p>
        </div>
        <Button asChild className="ghost"><Link href="/crm/clients">← Back to Clients</Link></Button>
      </div>

      {query.status === "contact-added" && <div className="notice ok" role="status">Contact added.</div>}
      {query.status === "contact-error" && <div className="notice err" role="alert">Could not add the contact.</div>}
      {query.status === "note-added" && <div className="notice ok" role="status">Note added.</div>}
      {query.status === "note-error" && <div className="notice err" role="alert">Could not add the note.</div>}

      {client.notes && (
        <div className="panel">
          <h2>Notes</h2>
          <p style={{ color: "var(--ws-muted)", margin: 0 }}>{client.notes}</p>
        </div>
      )}

      <div className="ws-split">
        <div className="panel">
          <h2>Contacts</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Title</th>
                  <th>Email</th>
                  <th>Phone</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}{c.is_primary ? <span className="pill active" style={{ marginLeft: "0.5rem" }}>primary</span> : null}</td>
                    <td>{c.title || "—"}</td>
                    <td>{c.email || "—"}</td>
                    <td>{c.phone || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!contacts.length && <p>No contacts yet.</p>}
          </div>
          <form className="form" action={addContact} style={{ marginTop: "1.1rem" }}>
            <input type="hidden" name="client_id" value={id} />
            <div className="form two">
              <label>Name<input name="name" required maxLength={120} /></label>
              <label>Title<input name="title" maxLength={120} /></label>
              <label>Email<input name="email" type="email" maxLength={254} /></label>
              <label>Phone<input name="phone" maxLength={40} /></label>
            </div>
            <label className="ws-check">
              <input name="is_primary" type="checkbox" value="true" />
              Primary contact
            </label>
            <div className="ws-btn-row">
              <Button type="submit">Add Contact</Button>
            </div>
          </form>
        </div>

        <div className="panel">
          <h2>Job Orders</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Location</th>
                  <th>Openings</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td><Link className="text-link" href={`/crm/jobs/${j.id}`}>{j.title}</Link></td>
                    <td>{j.location || "—"}</td>
                    <td>{j.openings ?? 0}</td>
                    <td><span className={`pill ${JOB_PILL[j.status] || "new"}`}>{String(j.status).replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!jobs.length && <p>No job orders for this client yet.</p>}
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Activity</h2>
        <form className="form inline" action={addClientNote} style={{ marginBottom: "1.2rem" }}>
          <input type="hidden" name="client_id" value={id} />
          <label style={{ flex: 1, minWidth: "min(360px, 100%)" }}>
            Add note
            <input name="body" required maxLength={4000} placeholder="Log a call, email, or note…" />
          </label>
          <Button type="submit">Add</Button>
        </form>
        {activity.length ? (
          <ul className="timeline">
            {activity.map((a) => (
              <li className="timeline-item" key={a.id}>
                <div className="timeline-top">
                  <span className="timeline-kind">{String(a.kind).replace("_", " ")}</span>
                  <span className="timeline-time">{a.created_at ? new Date(a.created_at as string).toLocaleString() : ""}</span>
                </div>
                {a.body ? <p>{a.body}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p>No activity logged yet.</p>
        )}
      </div>
    </>
  );
}
