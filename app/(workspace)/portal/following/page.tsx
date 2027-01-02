import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { unfollow } from "./actions";

type Follow = { client_id: string; created_at: string; client: { name: string } | { name: string }[] | null };
type Page = { id: string; client_id: string; published: boolean };

function one<T>(v: T | T[] | null | undefined): T | undefined {
  return Array.isArray(v) ? v[0] : v ?? undefined;
}

export default async function Following() {
  const { db } = await requireRole(["user"]);
  const { data } = await db
    .from("company_follows")
    .select("client_id,created_at,client:clients(name)")
    .order("created_at", { ascending: false })
    .limit(200);
  const follows = (data as Follow[]) ?? [];
  const ids = follows.map((f) => f.client_id);
  let pages = new Map<string, Page>();
  if (ids.length) {
    const { data: pageRows } = await db.from("company_pages").select("id,client_id,published").in("client_id", ids);
    pages = new Map(((pageRows as Page[]) ?? []).map((p) => [p.client_id, p]));
  }

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Companies you follow</h1>
          <p>Follow companies to keep their pages handy. Open a page to read reviews or apply.</p>
        </div>
      </div>
      <section className="panel scroll">
        {follows.length ? (
          <table>
            <thead><tr><th>Company</th><th>Followed</th><th></th></tr></thead>
            <tbody>
              {follows.map((f) => {
                const name = one<{ name: string }>(f.client)?.name || "Company";
                const page = pages.get(f.client_id);
                return (
                  <tr key={f.client_id}>
                    <td>{page?.published ? <Link href={`/companies/${page.id}`}>{name}</Link> : name}</td>
                    <td>{new Date(f.created_at).toLocaleDateString()}</td>
                    <td>
                      <form action={unfollow}>
                        <input type="hidden" name="client_id" value={f.client_id} />
                        <SubmitButton className="ghost" pendingLabel="…">Unfollow</SubmitButton>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p>You don&apos;t follow any companies yet. Browse the <Link href="/companies">company directory</Link>.</p>
        )}
      </section>
    </>
  );
}
