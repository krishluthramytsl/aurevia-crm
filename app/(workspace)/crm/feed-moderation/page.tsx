import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { moderatePost } from "./actions";

type Report = { id: string; post_id: string; reason: string | null; created_at: string };
type Post = { id: string; body: string; hidden: boolean };

export default async function FeedModeration({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);

  const [{ data: reportRows }, { data: postRows }] = await Promise.all([
    db.from("post_reports").select("id,post_id,reason,created_at").order("created_at", { ascending: false }).limit(500),
    db.from("posts").select("id,body,hidden").limit(2000),
  ]);
  const reports = (reportRows as Report[]) ?? [];
  const posts = new Map(((postRows as Post[]) ?? []).map((p) => [p.id, p]));

  // Group reports by post, keep the latest reason + count.
  const byPost = new Map<string, { count: number; latest: string; reason: string | null }>();
  for (const r of reports) {
    const cur = byPost.get(r.post_id);
    if (cur) cur.count++;
    else byPost.set(r.post_id, { count: 1, latest: r.created_at, reason: r.reason });
  }
  const reported = [...byPost.entries()].sort((a, b) => b[1].count - a[1].count);
  const hidden = ((postRows as Post[]) ?? []).filter((p) => p.hidden);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Feed moderation</h1>
          <p>Review reported posts and hide anything that breaks community rules. Hidden posts stay out of the feed.</p>
        </div>
      </div>
      {status === "done" && <div className="notice ok" role="status">Post updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed.</div>}

      <section className="panel scroll">
        <h2>Reported posts</h2>
        {reported.length ? reported.map(([postId, info]) => {
          const post = posts.get(postId);
          return (
            <div key={postId} style={{ borderTop: "1px solid var(--ws-border,#eee)", paddingTop: "0.7rem", marginTop: "0.7rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                <strong>{info.count} report(s)</strong>
                <span>{post?.hidden ? <span className="pill rejected">hidden</span> : <span className="pill">visible</span>}</span>
              </div>
              <p style={{ whiteSpace: "pre-wrap" }}>{post ? post.body : "(post removed)"}</p>
              {info.reason && <p style={{ color: "var(--ws-muted)", fontSize: "0.85rem" }}>Latest reason: {info.reason}</p>}
              {post && (
                <form action={moderatePost}>
                  <input type="hidden" name="id" value={post.id} />
                  <input type="hidden" name="hidden" value={post.hidden ? "0" : "1"} />
                  <SubmitButton className="ghost" pendingLabel="…">{post.hidden ? "Unhide" : "Hide post"}</SubmitButton>
                </form>
              )}
            </div>
          );
        }) : <p>No reported posts.</p>}
      </section>

      <section className="panel scroll">
        <h2>Hidden posts</h2>
        {hidden.length ? hidden.map((p) => (
          <div key={p.id} style={{ borderTop: "1px solid var(--ws-border,#eee)", paddingTop: "0.7rem", marginTop: "0.7rem" }}>
            <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
            <form action={moderatePost}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="hidden" value="0" />
              <SubmitButton className="ghost" pendingLabel="…">Unhide</SubmitButton>
            </form>
          </div>
        )) : <p>No hidden posts.</p>}
      </section>
    </>
  );
}
