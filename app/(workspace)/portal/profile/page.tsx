import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { setMyName } from "../actions";
import { addExperience, addEducation, addSkill, addLanguage, addCertification, deleteRow, saveNotificationPrefs } from "./background";

type Exp = { id: string; company: string; title: string; start_date: string | null; end_date: string | null; is_current: boolean; summary: string | null };
type Edu = { id: string; institution: string; degree: string | null; field: string | null; start_year: number | null; end_year: number | null; grade: string | null };
type Skl = { term_id: string; level: string; years: number | null; taxonomy_terms: { name: string } | { name: string }[] | null };
type Lng = { name: string; proficiency: string };
type Crt = { id: string; name: string; issuer: string | null; year: number | null; url: string | null };
type Term = { id: string; name: string };

function one<T>(v: T | T[] | null | undefined): T | undefined { return Array.isArray(v) ? v[0] : (v ?? undefined); }

async function savePreferences(form: FormData) {
  "use server";
  const {db,profile}=await requireRole(["user"]);
  const field=(key:string)=>String(form.get(key)??"").trim();
  const {error}=await db.from("job_preferences").upsert({
    candidate:profile.id, title:field("title"), location:field("location"),
    employment_type:field("employment_type"), work_mode:field("work_mode"),
    annual_ctc:field("annual_ctc")||null, notice_days:field("notice_days")||null,
    current_ctc:field("current_ctc")||null,
    fixed_ctc:field("fixed_ctc")||null, variable_ctc:field("variable_ctc")||null,
    buyout:form.has("buyout"),
    visibility:form.has("hidden")?"hidden":"listed",
    relocate:form.has("relocate"),
    work_eligibility:["citizen","work_permit","need_sponsorship","other"].includes(field("work_eligibility"))?field("work_eligibility"):null
  });
  revalidatePath("/portal/profile");
  redirect("/portal/profile?status="+(error?"preferences-error":"preferences")+"#preferences");
}

export default async function PortalProfile({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db, profile }, { status }] = await Promise.all([
    requireRole(["user"]),
    searchParams,
  ]);
  const [{data:claims},{data:p,error},{data:expData},{data:eduData},{data:sklData},{data:lngData},{data:crtData},{data:termData}] = await Promise.all([
    db.auth.getClaims(),
    db.from("job_preferences").select("*").eq("candidate",profile.id).maybeSingle(),
    db.from("candidate_experiences").select("*").eq("candidate",profile.id).order("start_date",{ascending:false}),
    db.from("candidate_educations").select("*").eq("candidate",profile.id).order("end_year",{ascending:false}),
    db.from("candidate_skills").select("term_id,level,years,taxonomy_terms(name)").eq("candidate",profile.id),
    db.from("candidate_languages").select("name,proficiency").eq("candidate",profile.id),
    db.from("candidate_certifications").select("*").eq("candidate",profile.id).order("year",{ascending:false}),
    db.from("taxonomy_terms").select("id,name").eq("kind","skill").eq("active",true).order("name").limit(500),
  ]);
  const exps=(expData as Exp[])??[], edus=(eduData as Edu[])??[], skls=(sklData as Skl[])??[];
  const lngs=(lngData as Lng[])??[], crts=(crtData as Crt[])??[], terms=(termData as Term[])??[];
  const {data:npData}=await db.from("notification_prefs").select("*").eq("profile_id",profile.id).maybeSingle();
  const np=(npData as Record<string,boolean>|null);
  const npOn=(k:string)=>np?Boolean(np[k]):true;
  const email = ((claims?.claims as Record<string, unknown> | undefined)?.email as string | undefined) ?? "—";
  const empId = `EMP-${profile.id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const initials = (profile.full_name || "You").trim().slice(0, 1).toUpperCase();

  const rows = [
    { k: "Email", v: email },
    { k: "Candidate ID", v: empId },
    { k: "Account status", v: profile.active ? "Active" : "Inactive" },
  ];

  return (
    <>
      <h1>My Profile</h1>
      <p>Your account details. Keep your name up to date so your advisor can reach you.</p>

      {status === "saved" && <div className="notice ok" role="status">Profile updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save your changes.</div>}

      <div className="panel ws-profile">
        <div className="ws-profile-head">
          <span className="av ws-av-lg">{initials}</span>
          <div>
            <h2 style={{ margin: 0 }}>{profile.full_name || "Candidate"}</h2>
            <span className="role-chip ws-rolechip">Candidate</span>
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
      <section id="preferences" className="panel">
        <h2>Job preferences</h2>
        <p>Only you can see these details. Job searches use title, location and employment type.</p>
        {status==="preferences" && <p role="status">Preferences saved.</p>}
        {status==="preferences-error" && <p role="alert">Could not save preferences. Check the values and retry.</p>}
        {error ? <p role="alert">Preferences are unavailable.</p> : <form className="form" action={savePreferences}>
          <label>Job title<input name="title" maxLength={100} defaultValue={p?.title}/></label>
          <label>Preferred location<input name="location" maxLength={100} defaultValue={p?.location}/></label>
          <label>Employment type<select name="employment_type" defaultValue={p?.employment_type}>
            <option value="">Any</option><option value="fulltime">Full-time</option>
            <option value="contract">Contract</option><option value="contract_to_hire">Contract to hire</option>
          </select></label>
          <label>Work mode<select name="work_mode" defaultValue={p?.work_mode}>
            <option value="">Any</option><option>Remote</option><option>Hybrid</option><option>On-site</option>
          </select></label>
          <label>Expected annual CTC (INR)<input type="number" min={0} max={9999999999} name="annual_ctc" defaultValue={p?.annual_ctc??""}/></label>
          <label>Current CTC (INR)<input type="number" min={0} max={9999999999} name="current_ctc" defaultValue={p?.current_ctc??""}/></label>
          <label>Expected — fixed (INR)<input type="number" min={0} max={9999999999} name="fixed_ctc" defaultValue={p?.fixed_ctc??""}/></label>
          <label>Expected — variable (INR)<input type="number" min={0} max={9999999999} name="variable_ctc" defaultValue={p?.variable_ctc??""}/></label>
          <label>Notice period in days<input type="number" min={0} max={365} name="notice_days" defaultValue={p?.notice_days??""}/></label>
          <label style={{display:"flex",flexDirection:"row",gap:"0.5rem",alignItems:"center"}}><input type="checkbox" style={{width:"auto"}} name="buyout" defaultChecked={p?.buyout??false}/> Notice buyout available</label>
          <label>Work eligibility<select name="work_eligibility" defaultValue={p?.work_eligibility??""}>
            <option value="">Prefer not to say</option>
            <option value="citizen">Citizen / permanent resident</option>
            <option value="work_permit">Have a work permit / visa</option>
            <option value="need_sponsorship">Need sponsorship</option>
            <option value="other">Other</option>
          </select></label>
          <label><input type="checkbox" name="relocate" defaultChecked={p?.relocate}/> Open to relocation</label>
          <label><input type="checkbox" name="hidden" defaultChecked={p?.visibility==="hidden"}/> Hide my profile from recruiter talent search</label>
          <div><Button>Save preferences</Button></div>
          {p && <Link className="text-link" href={"/jobs?"+new URLSearchParams({q:p.title,location:p.location,type:p.employment_type})}>Search jobs with saved preferences</Link>}
        </form>}
      </section>

      <section id="background" className="panel">
        <h2>Experience</h2>
        {exps.length ? <ul className="ws-deflist">{exps.map(e=>(
          <li key={e.id} style={{display:"flex",justifyContent:"space-between",gap:"1rem",alignItems:"start"}}>
            <span><strong>{e.title}</strong> — {e.company}<br/>
              <small>{e.start_date??"?"} – {e.is_current?"present":(e.end_date??"?")}</small>
              {e.summary && <><br/><span style={{whiteSpace:"pre-wrap"}}>{e.summary}</span></>}</span>
            <form action={deleteRow}><input type="hidden" name="table" value="experience"/><input type="hidden" name="id" value={e.id}/><button className="text-link" type="submit">Remove</button></form>
          </li>))}</ul> : <p>No experience added.</p>}
        <form className="form" action={addExperience}>
          <label>Company<input name="company" maxLength={160} required/></label>
          <label>Title<input name="title" maxLength={160} required/></label>
          <label>Start date<input type="date" name="start_date"/></label>
          <label>End date<input type="date" name="end_date"/></label>
          <label><input type="checkbox" name="is_current"/> Current role</label>
          <label>Summary<textarea name="summary" maxLength={2000} rows={3}/></label>
          <div><Button>Add experience</Button></div>
        </form>
      </section>

      <section className="panel">
        <h2>Education</h2>
        {edus.length ? <ul className="ws-deflist">{edus.map(e=>(
          <li key={e.id} style={{display:"flex",justifyContent:"space-between",gap:"1rem"}}>
            <span><strong>{e.institution}</strong>{e.degree&&` — ${e.degree}`}{e.field&&`, ${e.field}`}<br/>
              <small>{e.start_year??"?"} – {e.end_year??"?"}{e.grade&&` · ${e.grade}`}</small></span>
            <form action={deleteRow}><input type="hidden" name="table" value="education"/><input type="hidden" name="id" value={e.id}/><button className="text-link" type="submit">Remove</button></form>
          </li>))}</ul> : <p>No education added.</p>}
        <form className="form" action={addEducation}>
          <label>Institution<input name="institution" maxLength={160} required/></label>
          <label>Degree<input name="degree" maxLength={120}/></label>
          <label>Field<input name="field" maxLength={120}/></label>
          <label>Start year<input type="number" name="start_year" min={1950} max={2100}/></label>
          <label>End year<input type="number" name="end_year" min={1950} max={2100}/></label>
          <label>Grade<input name="grade" maxLength={60}/></label>
          <div><Button>Add education</Button></div>
        </form>
      </section>

      <section className="panel">
        <h2>Skills</h2>
        {skls.length ? <ul>{skls.map(s=>(
          <li key={s.term_id}>{one(s.taxonomy_terms)?.name??"—"} · {s.level}{s.years!=null&&` · ${s.years}y`}
            {" "}<form style={{display:"inline"}} action={deleteRow}><input type="hidden" name="table" value="skill"/><input type="hidden" name="id" value={s.term_id}/><button className="text-link" type="submit">×</button></form>
          </li>))}</ul> : <p>No skills added.</p>}
        {terms.length ? <form className="form" action={addSkill}>
          <label>Skill<select name="term_id" required defaultValue="">
            <option value="" disabled>Choose a skill</option>
            {terms.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select></label>
          <label>Level<select name="level" defaultValue="intermediate">
            <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option><option value="expert">Expert</option>
          </select></label>
          <label>Years<input type="number" name="years" min={0} max={60} step={0.5}/></label>
          <div><Button>Add skill</Button></div>
        </form> : <p>No skill taxonomy is configured yet.</p>}
      </section>

      <section className="panel">
        <h2>Languages</h2>
        {lngs.length ? <ul>{lngs.map(l=>(
          <li key={l.name}>{l.name} · {l.proficiency}
            {" "}<form style={{display:"inline"}} action={deleteRow}><input type="hidden" name="table" value="language"/><input type="hidden" name="id" value={l.name}/><button className="text-link" type="submit">×</button></form>
          </li>))}</ul> : <p>No languages added.</p>}
        <form className="form" action={addLanguage}>
          <label>Language<input name="name" maxLength={60} required/></label>
          <label>Proficiency<select name="proficiency" defaultValue="professional">
            <option value="basic">Basic</option><option value="conversational">Conversational</option>
            <option value="professional">Professional</option><option value="native">Native</option>
          </select></label>
          <div><Button>Add language</Button></div>
        </form>
      </section>

      <section className="panel">
        <h2>Certifications</h2>
        {crts.length ? <ul className="ws-deflist">{crts.map(c=>(
          <li key={c.id} style={{display:"flex",justifyContent:"space-between",gap:"1rem"}}>
            <span><strong>{c.name}</strong>{c.issuer&&` — ${c.issuer}`}{c.year&&` (${c.year})`}{c.url&&<> · <a className="text-link" href={c.url} target="_blank" rel="noreferrer">link</a></>}</span>
            <form action={deleteRow}><input type="hidden" name="table" value="certification"/><input type="hidden" name="id" value={c.id}/><button className="text-link" type="submit">Remove</button></form>
          </li>))}</ul> : <p>No certifications added.</p>}
        <form className="form" action={addCertification}>
          <label>Name<input name="name" maxLength={160} required/></label>
          <label>Issuer<input name="issuer" maxLength={120}/></label>
          <label>Year<input type="number" name="year" min={1950} max={2100}/></label>
          <label>URL<input name="url" maxLength={500} type="url"/></label>
          <div><Button>Add certification</Button></div>
        </form>
      </section>

      <section className="panel">
        <h2>Notification preferences</h2>
        <form className="form" action={saveNotificationPrefs}>
          <label><input type="checkbox" name="in_app_enabled" defaultChecked={npOn("in_app_enabled")}/> In-app notifications</label>
          <label><input type="checkbox" name="email_enabled" defaultChecked={npOn("email_enabled")}/> Email notifications</label>
          <label><input type="checkbox" name="job_alerts" defaultChecked={npOn("job_alerts")}/> Job alerts</label>
          <label><input type="checkbox" name="application_updates" defaultChecked={npOn("application_updates")}/> Application updates</label>
          <label><input type="checkbox" name="message_alerts" defaultChecked={npOn("message_alerts")}/> Message alerts</label>
          <div><Button>Save preferences</Button></div>
        </form>
      </section>
    </>
  );
}
