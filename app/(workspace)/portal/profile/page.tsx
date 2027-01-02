import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { setMyName } from "../actions";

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
  const [{data:claims},{data:p,error}] = await Promise.all([
    db.auth.getClaims(),
    db.from("job_preferences").select("*").eq("candidate",profile.id).maybeSingle()
  ]);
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
          <div><Button>Save preferences</Button></div>
          {p && <Link className="text-link" href={"/jobs?"+new URLSearchParams({q:p.title,location:p.location,type:p.employment_type})}>Search jobs with saved preferences</Link>}
        </form>}
      </section>
    </>
  );
}
