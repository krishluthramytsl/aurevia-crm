import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createWallet, adjustCredits } from "./actions";

type Wallet = {
  id: string;
  name: string;
  kind: string;
  balance: number;
  created_at: string;
};
type Ledger = {
  id: string;
  wallet_id: string;
  delta: number;
  reason: string | null;
  balance_after: number | null;
  created_at: string;
};

const KIND_LABEL: Record<string, string> = {
  unlock: "Unlock",
  message: "Message",
  assessment: "Assessment",
  boost: "Boost",
  ai: "AI",
};

export default async function Credits({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);
  const [{ data: walletRows, error: walletError }, { data: ledgerRows, error: ledgerError }] = await Promise.all([
    db
      .from("credit_wallets")
      .select("id,name,kind,balance,created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    db
      .from("credit_ledger")
      .select("id,wallet_id,delta,reason,balance_after,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (walletError || ledgerError) return <p role="alert" className="notice err">Credits are unavailable. Check the wallet migration and database access.</p>;
  const wallets = (walletRows as Wallet[]) ?? [];
  const ledger = (ledgerRows as Ledger[]) ?? [];
  const nameOf = new Map(wallets.map((w) => [w.id, w.name]));
  const total = wallets.reduce((n, w) => n + w.balance, 0);

  return (
    <>
      <div className="ws-head">
        <h1>Credits</h1>
        <p>Internal credit wallets and their ledger. Create a wallet for a kind of credit, then adjust its balance. Every change is recorded with the resulting balance.</p>
      </div>

      {status === "created" && <div className="notice ok" role="status">Wallet created.</div>}
      {status === "adjusted" && <div className="notice ok" role="status">Balance adjusted.</div>}
      {status === "insufficient" && <div className="notice err" role="alert">Insufficient balance. The adjustment was rejected.</div>}
      {status === "error" && <div className="notice err" role="alert">Something was rejected. Check the fields.</div>}

      <div className="metric-grid">
        <div className="metric"><strong>{wallets.length}</strong><span>Wallets</span></div>
        <div className="metric"><strong>{total}</strong><span>Total balance</span></div>
        <div className="metric"><strong>{ledger.length}</strong><span>Recent entries</span></div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Create a wallet</h2>
        <form className="form" action={createWallet}>
          <div className="form two">
            <label>Name<input name="name" required maxLength={120} placeholder="Profile unlocks" /></label>
            <label>
              Kind
              <select name="kind" required defaultValue="">
                <option value="" disabled>Select a kind…</option>
                {Object.entries(KIND_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          <div><SubmitButton pendingLabel="Creating…">Create wallet</SubmitButton></div>
        </form>
      </div>

      <div className="panel scroll">
        <h2>Wallets</h2>
        {wallets.length ? (
          <table>
            <thead><tr><th>Name</th><th>Kind</th><th>Balance</th><th>Adjust</th></tr></thead>
            <tbody>
              {wallets.map((w) => (
                <tr key={w.id}>
                  <td>{w.name}</td>
                  <td><span className={`pill ${w.kind}`}>{KIND_LABEL[w.kind] ?? w.kind}</span></td>
                  <td><strong>{w.balance}</strong></td>
                  <td>
                    <form className="form" action={adjustCredits}>
                      <input type="hidden" name="wallet" value={w.id} />
                      <div className="form two">
                        <label>Delta<input name="delta" type="number" step={1} required placeholder="-5 or 10" /></label>
                        <label>Reason<input name="reason" maxLength={200} placeholder="Why" /></label>
                      </div>
                      <div><SubmitButton pendingLabel="Adjusting…">Adjust</SubmitButton></div>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No wallets yet. Create one above.</p>
        )}
      </div>

      <div className="panel scroll">
        <h2>Recent ledger</h2>
        {ledger.length ? (
          <table>
            <thead><tr><th>Wallet</th><th>Delta</th><th>Balance after</th><th>Reason</th><th>When</th></tr></thead>
            <tbody>
              {ledger.map((l) => (
                <tr key={l.id}>
                  <td>{nameOf.get(l.wallet_id) || "—"}</td>
                  <td>{l.delta > 0 ? `+${l.delta}` : l.delta}</td>
                  <td>{l.balance_after ?? "—"}</td>
                  <td>{l.reason || "—"}</td>
                  <td>{new Date(l.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No ledger entries yet.</p>
        )}
      </div>
    </>
  );
}
