import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { epf, esi, professionalTaxMaharashtra, gratuity, monthlyToCtc } from "@/lib/statutory";
import { computeGst, computeTds } from "@/lib/tax";
import type { TdsSection, PayeeType } from "@/lib/tax";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

function num(v: string | undefined, fallback = 0): number {
  const n = parseFloat(v ?? "");
  return isFinite(n) ? n : fallback;
}

// Server component: all figures computed from the GET query. No DB, works live.
export default async function Calculators({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const [, params] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);

  const grossMonthly = num(params.gross, 20000);
  const pfWage = num(params.pfwage, Math.min(grossMonthly, 15000));
  const years = num(params.years, 5);
  const months = num(params.months, 0);

  const e = epf(pfWage);
  const i = esi(grossMonthly);
  const pt = professionalTaxMaharashtra(grossMonthly);
  const grat = gratuity(grossMonthly, years, months);
  const ctc = monthlyToCtc({ grossMonthly, pfWage });

  const feeAmount = num(params.fee, 100000);
  const interState = params.gststate === "inter";
  const gst = computeGst(feeAmount, interState);

  const section = (["194C", "194J_professional", "194J_technical"] as const).includes(
    params.section as TdsSection,
  )
    ? (params.section as TdsSection)
    : "194J_professional";
  const payeeType: PayeeType = params.payee === "individual_huf" ? "individual_huf" : "other";
  const hasPan = params.pan !== "no";
  const tds = computeTds({ section, amount: feeAmount, payeeType, hasPan });

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Cost & payout calculators</h1>
          <p>Indicative India statutory + tax figures. Confirm with a CA before payroll or filing.</p>
        </div>
      </div>

      <div className="ws-split">
        <section className="panel">
          <h2>Payroll statutory (monthly)</h2>
          <form className="form" method="get">
            <div className="form two">
              <label>Gross monthly (₹)<input name="gross" type="number" min={0} defaultValue={grossMonthly} /></label>
              <label>PF wage basic+DA (₹)<input name="pfwage" type="number" min={0} defaultValue={pfWage} /></label>
              <label>Years of service<input name="years" type="number" min={0} defaultValue={years} /></label>
              <label>Extra months<input name="months" type="number" min={0} max={11} defaultValue={months} /></label>
            </div>
            <div className="ws-btn-row"><Button type="submit">Calculate</Button></div>
          </form>
          <div className="metric-grid" style={{ marginTop: "1rem" }}>
            <div className="metric"><span className="label">EPF employee</span><span className="value">{inr(e.employee)}</span></div>
            <div className="metric"><span className="label">EPF employer</span><span className="value">{inr(e.employerEpf)}</span></div>
            <div className="metric"><span className="label">EPS (pension)</span><span className="value">{inr(e.employerEps)}</span></div>
            <div className="metric"><span className="label">ESI employee</span><span className="value">{i.applicable ? inr(i.employee) : "N/A"}</span></div>
            <div className="metric"><span className="label">ESI employer</span><span className="value">{i.applicable ? inr(i.employer) : "N/A"}</span></div>
            <div className="metric"><span className="label">Prof. tax (MH)</span><span className="value">{inr(pt)}</span></div>
            <div className="metric"><span className="label">Gratuity</span><span className="value">{grat > 0 ? inr(grat) : "< 5 yrs"}</span></div>
            <div className="metric"><span className="label">CTC / year</span><span className="value">{inr(ctc.ctcAnnual)}</span></div>
          </div>
        </section>

        <section className="panel">
          <h2>Vendor payout: GST & TDS</h2>
          <form className="form" method="get">
            <label>Taxable amount (₹)<input name="fee" type="number" min={0} defaultValue={feeAmount} /></label>
            <div className="form two">
              <label>GST place
                <select name="gststate" defaultValue={interState ? "inter" : "intra"}>
                  <option value="intra">Intra-state (CGST+SGST)</option>
                  <option value="inter">Inter-state (IGST)</option>
                </select>
              </label>
              <label>TDS section
                <select name="section" defaultValue={section}>
                  <option value="194J_professional">194J professional (10%)</option>
                  <option value="194J_technical">194J technical (2%)</option>
                  <option value="194C">194C contractor</option>
                </select>
              </label>
              <label>Payee type
                <select name="payee" defaultValue={payeeType}>
                  <option value="other">Company / firm</option>
                  <option value="individual_huf">Individual / HUF</option>
                </select>
              </label>
              <label>PAN available
                <select name="pan" defaultValue={hasPan ? "yes" : "no"}>
                  <option value="yes">Yes</option>
                  <option value="no">No (206AA 20%)</option>
                </select>
              </label>
            </div>
            <div className="ws-btn-row"><Button type="submit">Calculate</Button></div>
          </form>
          <div className="metric-grid" style={{ marginTop: "1rem" }}>
            <div className="metric"><span className="label">GST total</span><span className="value">{inr(gst.total)}</span></div>
            <div className="metric"><span className="label">CGST</span><span className="value">{inr(gst.cgst)}</span></div>
            <div className="metric"><span className="label">SGST</span><span className="value">{inr(gst.sgst)}</span></div>
            <div className="metric"><span className="label">IGST</span><span className="value">{inr(gst.igst)}</span></div>
            <div className="metric"><span className="label">TDS rate</span><span className="value">{(tds.rate * 100).toFixed(1)}%</span></div>
            <div className="metric"><span className="label">TDS deducted</span><span className="value">{inr(tds.tds)}</span></div>
            <div className="metric"><span className="label">Net payout</span><span className="value">{inr(tds.net)}</span></div>
          </div>
        </section>
      </div>
    </>
  );
}
