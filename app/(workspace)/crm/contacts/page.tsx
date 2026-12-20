import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { addContact, removeContact } from "./actions";

type Client = { id: string; name: string };
type Contact = { id: string; client_id: string; name: string; email: string | null; phone: string | null; role: string | null };

export default async function Contacts({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: cl }, { data: ct }] = await Promise.all([
    db.from("clients").select("id,name").order("name", { ascending: true }).limit(500),
    db.from("client_contacts").select("id,client_id,name,email,phone,role").order("created_at", { ascending: false }).limit(1000),
  ]);
  const clients = (cl as Client[]) ?? [];
  const contacts = (ct as Contact[]) ?? [];
  const nameOf = new Map(clients.map((c) => [c.id, c.name]));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Client contacts</h1>
          <p>People to reach at each client company.</p>
        </div>
      </div>
      {status === "added" && <div className="notice ok" role="status">Contact added.</div>}
      {status === "removed" && <div className="notice ok" role="status">Contact removed.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Add contact</h2>
        {clients.length ? (
          <form className="form" action={addContact}>
            <div className="form two">
              <label>Client
                <select name="client" required defaultValue="">
                  <option value="" disabled>Select…</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Name<input name="name" required maxLength={160} /></label>
              <label>Email<input name="email" type="email" maxLength={320} /></label>
              <label>Phone<input name="phone" maxLength={40} /></label>
              <label>Role<input name="role" maxLength={120} placeholder="Hiring manager" /></label>
            </div>
            <div><SubmitButton pendingLabel="Adding…">Add contact</SubmitButton></div>
          </form>
        ) : (
          <p>No clients yet. Add a client first.</p>
        )}
      </section>

      <section className="panel scroll">
        <h2>Contacts</h2>
        {contacts.length ? (
          <table>
            <thead><tr><th>Name</th><th>Client</th><th>Role</th><th>Email</th><th>Phone</th><th /></tr></thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{nameOf.get(c.client_id) || "—"}</td>
                  <td>{c.role || "—"}</td>
                  <td>{c.email || "—"}</td>
                  <td>{c.phone || "—"}</td>
                  <td>
                    <form action={removeContact}>
                      <input type="hidden" name="id" value={c.id} />
                      <SubmitButton pendingLabel="…">Remove</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No contacts yet.</p>
        )}
      </section>
    </>
  );
}
