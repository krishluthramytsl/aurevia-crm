import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { money } from "../shared";
import { createInvoice, addInvoiceLine, setInvoiceStatus, addRateCard } from "./actions";

const STATUSES = ["draft", "sent", "paid", "void"] as const;
type Client = { id: string; name: string };
type Invoice = { id: string; number: string; status: string; issued_on: string; due_on: string | null; client_id: string | null; notes: string | null };
type Line = { id: string; invoice_id: string; description: string; quantity: number; unit_rate: number; amount: number };
type Rate = { id: string; client_id: string | null; role_title: string; bill_rate: number; pay_rate: number | null; effective_from: string };

export default async function Invoices({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: invData }, { data: cliData }, { data: rateData }] = await Promise.all([
    db.from("invoices").select("id,number,status,issued_on,due_on,client_id,notes").order("issued_on", { ascending: false }).limit(200),
    db.from("clients").select("id,name").order("name").limit(500),
    db.from("rate_cards").select("id,client_id,role_title,bill_rate,pay_rate,effective_from").order("effective_from", { ascending: false }).limit(200),
  ]);
  const invoices = (invData as Invoice[]) ?? [];
  const clients = (cliData as Client[]) ?? [];
  const rates = (rateData as Rate[]) ?? [];
  const clientName = new Map(clients.map((c) => [c.id, c.name]));

  const linesBy = new Map<string, Line[]>();
  if (invoices.length) {
    const { data: lineData } = await db.from("invoice_lines").select("id,invoice_id,description,quantity,unit_rate,amount").in("invoice_id", invoices.map((i) => i.id));
    for (const l of ((lineData as Line[]) ?? [])) (linesBy.get(l.invoice_id) ?? linesBy.set(l.invoice_id, []).get(l.invoice_id)!).push(l);
  }
  const totalOf = (id: string) => (linesBy.get(id) ?? []).reduce((s, l) => s + Number(l.amount), 0);

  return (
    <>
      <div className="ws-head"><div><h1>Invoices &amp; rate cards</h1>
        <p>Agency billing records. Payment collection is handled outside the platform.</p></div></div>
      {status === "invoice-saved" && <div className="notice ok" role="status">Saved.</div>}
      {status === "rate-saved" && <div className="notice ok" role="status">Rate card added.</div>}
      {status === "error" && <div className="notice err" role="alert">Check the fields and retry.</div>}

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>New invoice</h2>
        <form className="form two" action={createInvoice}>
          <label>Client<select name="client_id" defaultValue=""><option value="">— none —</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Number<input name="number" required maxLength={60} placeholder="INV-2027-001" /></label>
          <label>Due on<input type="date" name="due_on" /></label>
          <label>Notes<input name="notes" maxLength={2000} /></label>
          <div><Button type="submit">Create invoice</Button></div>
        </form>
      </div>

      {invoices.map((inv) => (
        <section className="panel" key={inv.id}>
          <h2 style={{ marginTop: 0 }}>{inv.number} <span className={`pill ${inv.status === "paid" ? "completed" : inv.status === "void" ? "no" : "qualified"}`}>{inv.status}</span></h2>
          <p>{inv.client_id ? clientName.get(inv.client_id) ?? "—" : "No client"} · issued {inv.issued_on}{inv.due_on ? ` · due ${inv.due_on}` : ""} · <strong>{money(totalOf(inv.id))}</strong></p>
          {(linesBy.get(inv.id) ?? []).length > 0 && (
            <table><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
              <tbody>{(linesBy.get(inv.id) ?? []).map((l) => (
                <tr key={l.id}><td>{l.description}</td><td>{l.quantity}</td><td>{money(Number(l.unit_rate))}</td><td>{money(Number(l.amount))}</td></tr>
              ))}</tbody></table>
          )}
          <details>
            <summary>Add line / change status</summary>
            <form className="form two" action={addInvoiceLine} style={{ marginTop: "0.6rem" }}>
              <input type="hidden" name="invoice_id" value={inv.id} />
              <label>Description<input name="description" required maxLength={300} /></label>
              <label>Quantity<input type="number" name="quantity" min={0} step="0.5" defaultValue={1} /></label>
              <label>Unit rate (₹)<input type="number" name="unit_rate" min={0} step="100" required /></label>
              <div><Button type="submit" className="ghost">Add line</Button></div>
            </form>
            <form className="form inline" action={setInvoiceStatus} style={{ marginTop: "0.5rem" }}>
              <input type="hidden" name="id" value={inv.id} />
              <label>Status<select name="status" defaultValue={inv.status}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
              <Button type="submit" className="ghost">Save status</Button>
            </form>
          </details>
        </section>
      ))}
      {!invoices.length && <p>No invoices yet.</p>}

      <section className="panel">
        <h2>Rate cards</h2>
        {rates.length ? <table><thead><tr><th>Client</th><th>Role</th><th>Bill</th><th>Pay</th><th>From</th></tr></thead>
          <tbody>{rates.map((r) => (
            <tr key={r.id}><td>{r.client_id ? clientName.get(r.client_id) ?? "—" : "—"}</td><td>{r.role_title}</td><td>{money(Number(r.bill_rate))}</td><td>{r.pay_rate != null ? money(Number(r.pay_rate)) : "—"}</td><td>{r.effective_from}</td></tr>
          ))}</tbody></table> : <p>No rate cards.</p>}
        <form className="form two" action={addRateCard} style={{ marginTop: "0.6rem" }}>
          <label>Client<select name="client_id" defaultValue=""><option value="">— none —</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Role title<input name="role_title" required maxLength={160} /></label>
          <label>Bill rate (₹)<input type="number" name="bill_rate" min={0} step="100" required /></label>
          <label>Pay rate (₹)<input type="number" name="pay_rate" min={0} step="100" /></label>
          <div><Button type="submit" className="ghost">Add rate card</Button></div>
        </form>
      </section>
    </>
  );
}
