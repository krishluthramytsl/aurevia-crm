import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { parseSalary, formatAnnualInr } from "@/lib/salary";
import { parseNotice, noticeBucket, NOTICE_LABEL } from "@/lib/notice";
import { parseExperience, formatMonths } from "@/lib/experience";
import { cityTier, TIER_LABEL } from "@/lib/citytier";
import { postalCircle, isValidPincode } from "@/lib/pincode";
import { matchSkills } from "@/lib/skills";

// DB-free screening helper: paste raw candidate fields, get normalised values.
// Pure client-of-libs; computed from the GET query. No database.
export default async function ScreeningHelper({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const [, params] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const salaryRaw = params.salary ?? "";
  const noticeRaw = params.notice ?? "";
  const expRaw = params.exp ?? "";
  const locationRaw = params.location ?? "";
  const pinRaw = params.pin ?? "";
  const candSkillsRaw = params.cskills ?? "";
  const reqSkillsRaw = params.rskills ?? "";
  const submitted = Boolean(salaryRaw || noticeRaw || expRaw || locationRaw || pinRaw || candSkillsRaw || reqSkillsRaw);

  const sal = parseSalary(salaryRaw);
  const noti = parseNotice(noticeRaw);
  const exp = parseExperience(expRaw);
  const tier = cityTier(locationRaw);
  const circle = postalCircle(pinRaw);
  const sk = matchSkills(candSkillsRaw, reqSkillsRaw);
  const hasSkills = Boolean(candSkillsRaw || reqSkillsRaw);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Screening helper</h1>
          <p>Paste raw candidate fields; get normalised values for filtering and matching. No data is saved.</p>
        </div>
      </div>

      <div className="ws-split">
        <section className="panel">
          <h2>Raw input</h2>
          <form className="form" method="get">
            <label>Expected salary<input name="salary" defaultValue={salaryRaw} placeholder="8-12 LPA / ₹60,000 per month" /></label>
            <label>Notice period<input name="notice" defaultValue={noticeRaw} placeholder="Immediate / 30 days / 2 months" /></label>
            <label>Experience<input name="exp" defaultValue={expRaw} placeholder="5+ years / 3-5 yrs 6 mo" /></label>
            <label>Location<input name="location" defaultValue={locationRaw} placeholder="Pune, Maharashtra / Remote" /></label>
            <label>PIN code<input name="pin" defaultValue={pinRaw} placeholder="560001" /></label>
            <label>Candidate skills<input name="cskills" defaultValue={candSkillsRaw} placeholder="JS, React, Node, AWS" /></label>
            <label>Required skills<input name="rskills" defaultValue={reqSkillsRaw} placeholder="JavaScript, React, Go" /></label>
            <div className="ws-btn-row"><Button type="submit">Normalise</Button></div>
          </form>
        </section>

        <section className="panel">
          <h2>Normalised</h2>
          {submitted ? (
            <div className="metric-grid">
              <div className="metric"><span className="label">Salary (annual)</span><span className="value">{sal.annualMin != null ? `${formatAnnualInr(sal.annualMin)}${sal.annualMax && sal.annualMax !== sal.annualMin ? "–" + formatAnnualInr(sal.annualMax) : ""}` : "—"}</span></div>
              <div className="metric"><span className="label">Notice</span><span className="value">{noti.days != null ? `${noti.days}d · ${NOTICE_LABEL[noticeBucket(noticeRaw)]}` : "—"}</span></div>
              <div className="metric"><span className="label">Experience (min)</span><span className="value">{exp.minMonths != null ? formatMonths(exp.minMonths) + (exp.maxMonths == null ? "+" : "") : "—"}</span></div>
              <div className="metric"><span className="label">City tier</span><span className="value">{locationRaw ? TIER_LABEL[tier] : "—"}</span></div>
              <div className="metric"><span className="label">PIN circle</span><span className="value">{pinRaw ? (isValidPincode(pinRaw) ? circle ?? "Valid (unmapped)" : "Invalid PIN") : "—"}</span></div>
              {hasSkills && <div className="metric"><span className="label">Skill match</span><span className="value">{sk.score}%</span></div>}
            </div>
          ) : (
            <p>Enter fields and submit to see normalised values.</p>
          )}
          {hasSkills && submitted && (
            <div style={{ marginTop: "1rem" }}>
              {sk.matched.length > 0 && <p style={{ margin: "0.3rem 0" }}>Matched: {sk.matched.map((s) => <span key={s} className="pill completed" style={{ marginRight: "0.3rem" }}>{s}</span>)}</p>}
              {sk.missing.length > 0 && <p style={{ margin: "0.3rem 0" }}>Missing: {sk.missing.map((s) => <span key={s} className="pill no" style={{ marginRight: "0.3rem" }}>{s}</span>)}</p>}
              {sk.extra.length > 0 && <p style={{ margin: "0.3rem 0", color: "var(--ws-muted)" }}>Extra: {sk.extra.join(", ")}</p>}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
