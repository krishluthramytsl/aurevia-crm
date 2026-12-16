import { requireRole } from "@/lib/access";
import { saveService } from "./actions";
import { Button } from "@/components/ui/button";

export default async function Content({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["super_admin"]),
    searchParams,
  ]);
  const { data, error } = await db
    .from("services")
    .select("slug,title,summary,description,published")
    .order("title");
  if (error) throw new Error("Could not load services");
  const entries = [{ slug: "", title: "", summary: "", description: "", published: false }, ...data];

  return (
    <>
      <h1>Service catalog</h1>
      <p>Publish and edit the services shown on the public site. Changes go live immediately.</p>
      {status === "error" && <div className="notice err" role="alert">The service could not be saved.</div>}
      {entries.map((item) => (
        <section className="panel" key={item.slug || "new"}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
            <h2 style={{ margin: 0 }}>{item.title || "Add a service"}</h2>
            {item.slug && <span className={`pill ${item.published ? "yes" : "no"}`}>{item.published ? "published" : "draft"}</span>}
          </div>
          <form className="form" action={saveService} style={{ marginTop: "1rem" }}>
            <label>URL slug<input name="slug" defaultValue={item.slug} readOnly={!!item.slug} required maxLength={70} placeholder="my-service" /></label>
            <label>Title<input name="title" defaultValue={item.title} required maxLength={120} /></label>
            <label>Summary<textarea name="summary" rows={2} defaultValue={item.summary} required maxLength={300} /></label>
            <label>Description<textarea name="description" rows={4} defaultValue={item.description} required maxLength={5000} /></label>
            <label style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "0.6rem" }}>
              <input style={{ width: "auto" }} type="checkbox" name="published" defaultChecked={item.published} /> Published
            </label>
            <div><Button type="submit">Save service</Button></div>
          </form>
        </section>
      ))}
    </>
  );
}
