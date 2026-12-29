import Link from "next/link";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { addContact, addClientNote, setClientKyc, decideClientKyc, setClientTerms } from "../actions";

const KYC_PILL: Record<string, string> = {
  verified: "completed",
  pending: "contacted",
  rejected: "closed",
  unverified: "new",
};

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
    .select("id,name,industry,website,status,location,notes,owner,created_at,gstin,pan,cin,kyc_status,kyc_note,fee_pct,payment_terms_days,rebate_scale,preferred_supplier,terms_note")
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

  // Client health score — heuristic from live signals, no stored value.
  const openJobs = jobs.filter((j) => j.status === "open").length;
  const filled = jobs.filter((j) => j.status === "filled").length;
  const decided = jobs.filter((j) => j.status === "filled" || j.status === "closed").length;
  const lastActivityMs = activity[0]?.created_at ? Date.now() - new Date(activity[0].created_at as string).getTime() : Infinity;
  const days = lastActivityMs / 86_400_000;
  let health = 50;
  health += Math.min(openJobs * 5, 20);
  if (decided > 0) health += Math.round((filled / decided) * 20) - 10;
  if (days <= 14) health += 15; else if (days <= 30) health += 5; else if (days !== Infinity) health -= 10; else health -= 5;
  if (client.preferred_supplier) health += 10;
  if (client.kyc_status === "verified") health += 10;
  health = Math.max(0, Math.min(100, health));
  const healthLabel = health >= 75 ? "Strong" : health >= 50 ? "Healthy" : health >= 30 ? "Watch" : "At risk";
  const healthPill = health >= 75 ? "completed" : health >= 50 ? "qualified" : health >= 30 ? "contacted" : "closed";

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>{client.name}</h1>
          <p>
            <span className={`pill ${CLIENT_PILL[client.status] || "new"}`}>{client.status}</span>
            {client.kyc_status === "verified" && <span className="pill completed" style={{ marginLeft: "0.4rem" }}>✓ KYC verified</span>}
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
      {query.status === "kyc-saved" && <div className="notice ok" role="status">KYC identifiers saved — status set to pending review.</div>}
      {query.status === "kyc-verified" && <div className="notice ok" role="status">KYC marked verified.</div>}
      {query.status === "kyc-rejected" && <div className="notice ok" role="status">KYC marked rejected.</div>}
      {query.status === "kyc-gstin" && <div className="notice err" role="alert">That GSTIN failed the format/checksum check.</div>}
      {query.status === "kyc-pan" && <div className="notice err" role="alert">That PAN is not a valid format.</div>}
      {query.status === "kyc-cin" && <div className="notice err" role="alert">That CIN is not a valid format.</div>}
      {query.status === "kyc-mismatch" && <div className="notice err" role="alert">The PAN does not match the PAN embedded in the GSTIN.</div>}
      {query.status === "kyc-error" && <div className="notice err" role="alert">Could not save KYC.</div>}
      {query.status === "terms-saved" && <div className="notice ok" role="status">Terms of business saved.</div>}
      {query.status === "terms-error" && <div className="notice err" role="alert">Could not save terms.</div>}

      <div className="panel">
        <h2>Client health <span className={`pill ${healthPill}`} style={{ marginLeft: "0.5rem" }}>{healthLabel} · {health}</span></h2>
        <p style={{ color: "var(--ws-muted)", marginTop: 0, fontSize: "0.9rem" }}>
          {openJobs} open {openJobs === 1 ? "role" : "roles"} · {decided > 0 ? `${Math.round((filled / decided) * 100)}% fill rate` : "no closed roles yet"} ·{" "}
          {days === Infinity ? "no activity logged" : days < 1 ? "active today" : `last activity ${Math.round(days)}d ago`}
          {client.preferred_supplier ? " · preferred supplier" : ""}
        </p>
        <p style={{ color: "var(--ws-muted)", fontSize: "0.8rem" }}>Indicative, computed from open roles, fill rate, recency, PSA and KYC.</p>
      </div>

      <div className="panel">
        <h2>KYC & verification</h2>
        <p style={{ color: "var(--ws-muted)", marginTop: 0 }}>
          Status: <span className={`pill ${KYC_PILL[client.kyc_status] || "new"}`}>{client.kyc_status || "unverified"}</span>
          {client.kyc_note ? ` · ${client.kyc_note}` : ""}
        </p>
        <p style={{ color: "var(--ws-muted)", fontSize: "0.85rem" }}>
          Identifiers are format- and checksum-checked only; this does not confirm the entity is genuine. Verify against official sources before marking verified.
        </p>
        <form className="form" action={setClientKyc}>
          <input type="hidden" name="client_id" value={id} />
          <div className="form two">
            <label>GSTIN<input name="gstin" maxLength={20} defaultValue={client.gstin || ""} placeholder="27AAPFU0939F1ZV" /></label>
            <label>PAN<input name="pan" maxLength={12} defaultValue={client.pan || ""} placeholder="AAPFU0939F" /></label>
            <label>CIN<input name="cin" maxLength={24} defaultValue={client.cin || ""} placeholder="L17110MH1973PLC019786" /></label>
          </div>
          <div className="ws-btn-row">
            <Button type="submit">Save identifiers</Button>
          </div>
        </form>
        <form className="form inline" action={decideClientKyc} style={{ marginTop: "0.8rem" }}>
          <input type="hidden" name="client_id" value={id} />
          <label style={{ flex: 1, minWidth: "min(320px, 100%)" }}>
            Decision note
            <input name="note" maxLength={500} placeholder="Checked GSTIN on GST portal…" />
          </label>
          <Button type="submit" name="decision" value="verified">Mark verified</Button>
          <Button type="submit" name="decision" value="rejected" className="ghost">Reject</Button>
        </form>
      </div>

      <div className="panel">
        <h2>Terms of business
          {client.preferred_supplier && <span className="pill active" style={{ marginLeft: "0.5rem" }}>Preferred supplier</span>}
        </h2>
        <p style={{ color: "var(--ws-muted)", marginTop: 0, fontSize: "0.9rem" }}>
          {client.fee_pct != null ? `Fee ${client.fee_pct}%` : "Fee —"}
          {client.payment_terms_days != null ? ` · ${client.payment_terms_days}-day terms` : ""}
          {client.rebate_scale ? ` · Rebate: ${client.rebate_scale}` : ""}
        </p>
        <form className="form" action={setClientTerms}>
          <input type="hidden" name="client_id" value={id} />
          <div className="form two">
            <label>Placement fee %<input name="fee_pct" type="number" min={0} max={100} step={0.01} defaultValue={client.fee_pct ?? ""} /></label>
            <label>Payment terms (days)<input name="payment_terms_days" type="number" min={0} max={365} defaultValue={client.payment_terms_days ?? ""} /></label>
          </div>
          <label>Rebate scale<input name="rebate_scale" maxLength={500} defaultValue={client.rebate_scale || ""} placeholder="e.g. 100% under 4wk, 50% under 8wk, 25% under 12wk" /></label>
          <label>Terms note<textarea name="terms_note" rows={2} maxLength={1000} defaultValue={client.terms_note || ""} /></label>
          <label className="ws-check">
            <input name="preferred_supplier" type="checkbox" value="true" defaultChecked={!!client.preferred_supplier} />
            Preferred supplier agreement in place
          </label>
          <div className="ws-btn-row"><Button type="submit">Save terms</Button></div>
        </form>
      </div>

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
