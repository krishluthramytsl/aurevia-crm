import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createPost, toggleReaction, addComment, repost, reportPost } from "./actions";

type Post = {
  id: string;
  author_name: string | null;
  body: string;
  created_at: string;
  likes: number;
  comments: number;
  liked: boolean;
  repost_of: string | null;
  orig_author_name: string | null;
  orig_body: string | null;
};
type Comment = { id: string; post_id: string; author: string; body: string; created_at: string };

export default async function Feed({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([
    requireRole(["user", "admin", "super_admin"]),
    searchParams,
  ]);
  const { data: fData } = await db.rpc("feed_posts", { p_limit: 50 });
  const posts = (fData as Post[]) ?? [];
  const ids = posts.map((p) => p.id);
  let comments: Comment[] = [];
  if (ids.length) {
    const { data: cData } = await db
      .from("post_comments")
      .select("id,post_id,author,body,created_at")
      .in("post_id", ids)
      .order("created_at", { ascending: true })
      .limit(2000);
    comments = (cData as Comment[]) ?? [];
  }
  const commentsByPost = new Map<string, Comment[]>();
  for (const c of comments) (commentsByPost.get(c.post_id) ?? commentsByPost.set(c.post_id, []).get(c.post_id)!).push(c);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Feed</h1>
          <p>Share updates with the community. Be professional and kind.</p>
        </div>
      </div>
      {status === "posted" && <div className="notice ok" role="status">Posted.</div>}
      {status === "commented" && <div className="notice ok" role="status">Comment added.</div>}
      {status === "reposted" && <div className="notice ok" role="status">Reposted.</div>}
      {status === "reported" && <div className="notice ok" role="status">Reported to moderators. Thank you.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel">
        <form className="form" action={createPost}>
          <label>Share something<textarea name="body" rows={3} maxLength={4000} required placeholder="What's on your mind?" /></label>
          <div><SubmitButton pendingLabel="Posting…">Post</SubmitButton></div>
        </form>
      </section>

      {posts.length ? posts.map((p) => (
        <section className="panel" key={p.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <strong>{p.author_name || "Member"}</strong>
            <span style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>{new Date(p.created_at).toLocaleString()}</span>
          </div>
          <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
          {p.repost_of && (
            <blockquote style={{ borderLeft: "3px solid var(--ws-border,#e5e5e5)", paddingLeft: "0.8rem", margin: "0.3rem 0", color: "var(--ws-muted)" }}>
              <strong>{p.orig_author_name || "Member"}</strong>
              <div style={{ whiteSpace: "pre-wrap" }}>{p.orig_body ?? "(original removed)"}</div>
            </blockquote>
          )}
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <form action={toggleReaction}>
              <input type="hidden" name="post_id" value={p.id} />
              <SubmitButton pendingLabel="…">{p.liked ? "♥" : "♡"} {p.likes}</SubmitButton>
            </form>
            <span style={{ fontSize: "0.8rem", color: "var(--ws-muted)" }}>{p.comments} comment(s)</span>
            {!p.repost_of && (
              <form action={repost}>
                <input type="hidden" name="post_id" value={p.id} />
                <SubmitButton className="ghost" pendingLabel="…">↻ Repost</SubmitButton>
              </form>
            )}
            <form action={reportPost} style={{ display: "flex", gap: "0.3rem" }}>
              <input type="hidden" name="post_id" value={p.id} />
              <input name="reason" maxLength={500} placeholder="Report reason" aria-label="Report reason" style={{ width: "9rem", fontSize: "0.78rem" }} />
              <SubmitButton className="ghost" pendingLabel="…">Report</SubmitButton>
            </form>
          </div>
          <div style={{ marginTop: "0.5rem", borderTop: "1px solid var(--ws-border, #e5e5e5)", paddingTop: "0.5rem" }}>
            {(commentsByPost.get(p.id) ?? []).map((c) => (
              <p key={c.id} style={{ fontSize: "0.85rem", margin: "0.2rem 0", whiteSpace: "pre-wrap" }}>{c.body}</p>
            ))}
            <form className="form inline" action={addComment} style={{ display: "flex", gap: "0.4rem", marginTop: "0.3rem" }}>
              <input type="hidden" name="post_id" value={p.id} />
              <input name="body" maxLength={2000} required placeholder="Add a comment…" style={{ flex: 1 }} />
              <SubmitButton pendingLabel="…">Comment</SubmitButton>
            </form>
          </div>
        </section>
      )) : <section className="panel"><p>No posts yet. Be the first.</p></section>}
    </>
  );
}
