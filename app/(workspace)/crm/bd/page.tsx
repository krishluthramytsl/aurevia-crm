import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { Building, Send, Target, Clock, Award, AlertCircle, TrendingUp } from "@/components/crm/icons";
import { createCompanyLead, setLeadStage, saveLeadContact } from "./actions";

const STAGES = ["new", "contacted", "demo", "trial", "proposal", "won", "lost"] as const;
type Stage = (typeof STAGES)[number];

const STAGE_LABEL: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  demo: "Demo",
  trial: "Trial",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
};

// Stages mapped onto the pill classes defined in app/style.css.
const STAGE_PILL: Record<Stage, string> = {
  new: "new",
  contacted: "contacted",
  demo: "active",
  trial: "onboarding",
  proposal: "qualified",
  won: "completed",
  lost: "closed",
};

type Lead = {
  id: string;
  company_name: string;
  industry: string | null;
  city: string | null;
  company_size: string | null;
  stage: string;
  score: number | null;
  source: string | null;
  created_at: string;
};
type Contact = {
  id: string;
  lead_id: string;
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
};

export default async function BusinessDevelopment({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);

  const [leadsRes, contactsRes] = await Promise.all([
    db
      .from("company_leads")
      .select("id,company_name,industry,city,company_size,stage,score,source,created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    db
      .from("lead_contacts")
      .select("id,lead_id,name,title,email,phone")
      .order("created_at", { ascending: true }),
  ]);
  if (leadsRes.error || contactsRes.error) return <p role="alert" className="notice err">Business development records are unavailable. Check the lead migration and database access.</p>;
  const leads = (leadsRes.data ?? []) as Lead[];
  const contacts = (contactsRes.data ?? []) as Contact[];

  const contactsByLead = new Map<string, Contact[]>();
  for (const c of contacts) {
    const list = contactsByLead.get(c.lead_id) ?? [];
    list.push(c);
    contactsByLead.set(c.lead_id, list);
  }

  const byStage: Record<Stage, Lead[]> = {
    new: [], contacted: [], demo: [], trial: [], proposal: [], won: [], lost: [],
  };
  for (const l of leads) {
    const s = (l.stage as Stage) ?? "new";
    if (byStage[s]) byStage[s].push(l);
  }

  const STAGE_ICON: Record<Stage, typeof Building> = {
    new: Building,
    contacted: Send,
    demo: Target,
    trial: Clock,
    proposal: TrendingUp,
    won: Award,
    lost: AlertCircle,
  };

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Business Development</h1>
          <p>Track prospective client companies through the agency sales pipeline, from first contact to won.</p>
        </div>
      </div>

      {status === "created" && <div className="notice ok" role="status">Company lead created.</div>}
      {status === "moved" && <div className="notice ok" role="status">Lead stage updated.</div>}
      {status === "contact" && <div className="notice ok" role="status">Contact saved.</div>}
      {status === "error" && <div className="notice err" role="alert">The change was rejected. Check the fields and try again.</div>}

      <div className="metric-grid">
        {STAGES.map((stage) => {
          const Icon = STAGE_ICON[stage];
          return (
            <div className="metric" key={stage}>
              <span className="ic"><Icon /></span>
              <p className="label">{STAGE_LABEL[stage]}</p>
              <p className="value">{byStage[stage].length}</p>
            </div>
          );
        })}
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>New company lead</h2>
        <form className="form" action={createCompanyLead}>
          <div className="form two">
            <label>Company<input name="company_name" required maxLength={200} placeholder="Acme Corp" /></label>
            <label>Industry<input name="industry" maxLength={120} placeholder="Fintech" /></label>
            <label>City<input name="city" maxLength={120} placeholder="London" /></label>
            <label>Company size<input name="company_size" maxLength={60} placeholder="200–500" /></label>
            <label>Source<input name="source" maxLength={120} placeholder="Referral" /></label>
            <label>Score (0–100)<input name="score" type="number" min={0} max={100} placeholder="60" /></label>
          </div>
          <div><SubmitButton pendingLabel="Creating…">Create lead</SubmitButton></div>
        </form>
      </div>

      <div className="kanban">
        {STAGES.map((stage) => {
          const list = byStage[stage];
          return (
            <div className="kanban-col" key={stage}>
              <div className="kanban-head">
                <span>{STAGE_LABEL[stage]}</span>
                <span className="kanban-count">{list.length}</span>
              </div>
              {list.map((l) => {
                const leadContacts = contactsByLead.get(l.id) ?? [];
                return (
                  <div className="kanban-card" key={l.id}>
                    <strong>{l.company_name}</strong>
                    <div style={{ color: "var(--ws-muted)", fontSize: "0.78rem", marginTop: "0.2rem" }}>
                      <span className={`pill ${STAGE_PILL[stage]}`}>{STAGE_LABEL[stage]}</span>
                      {l.score != null ? ` · score ${l.score}` : ""}
                      {l.industry ? ` · ${l.industry}` : ""}
                      {l.city ? ` · ${l.city}` : ""}
                      {l.company_size ? ` · ${l.company_size}` : ""}
                      {l.source ? ` · via ${l.source}` : ""}
                    </div>
                    {leadContacts.length > 0 && (
                      <ul style={{ margin: "0.5rem 0 0", padding: 0, listStyle: "none", fontSize: "0.78rem" }}>
                        {leadContacts.map((c) => (
                          <li key={c.id}>
                            {c.name}{c.title ? ` — ${c.title}` : ""}
                            {c.email ? ` · ${c.email}` : ""}
                            {c.phone ? ` · ${c.phone}` : ""}
                            <ContactEditor lead={l.id} contact={c} />
                          </li>
                        ))}
                      </ul>
                    )}
                    <form action={setLeadStage} className="form" style={{ marginTop: "0.55rem" }}>
                      <input type="hidden" name="id" value={l.id} />
                      <label>Move to
                        <select name="stage" required defaultValue="">
                          <option value="" disabled>Choose stage</option>
                          {STAGES.filter(s => s !== stage).map(s => (
                            <option key={s} value={s}>{STAGE_LABEL[s]}</option>
                          ))}
                        </select>
                      </label>
                      <SubmitButton pendingLabel="Moving...">Move lead</SubmitButton>
                    </form>
                    <ContactEditor lead={l.id} />
                  </div>
                );
              })}
              {!list.length && (
                <p style={{ color: "var(--ws-muted)", fontSize: "0.8rem", margin: 0 }}>No leads.</p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function ContactEditor({lead, contact}: {lead: string; contact?: Contact}) {
  return (
    <details style={{ marginTop: "0.55rem" }}>
      <summary style={{ cursor: "pointer", color: "var(--ws-muted)", fontSize: "0.78rem" }}>{contact ? "Edit contact" : "Add contact"}</summary>
      <form className="form" action={saveLeadContact} style={{ marginTop: "0.5rem" }}>
        <input type="hidden" name="lead" value={lead} />
        {contact && <input type="hidden" name="contact" value={contact.id} />}
        <label>Name<input name="name" defaultValue={contact?.name ?? ""} required maxLength={200} placeholder="Jane Doe" /></label>
        <label>Title<input name="title" defaultValue={contact?.title ?? ""} maxLength={120} placeholder="Head of Talent" /></label>
        <label>Email<input name="email" defaultValue={contact?.email ?? ""} type="email" maxLength={200} placeholder="jane@acme.com" /></label>
        <label>Phone<input name="phone" defaultValue={contact?.phone ?? ""} maxLength={60} placeholder="+44…" /></label>
        <div><SubmitButton pendingLabel="Saving…">Save contact</SubmitButton></div>
      </form>
    </details>
  );
}
