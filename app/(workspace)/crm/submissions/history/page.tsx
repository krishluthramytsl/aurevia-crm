import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { z } from "zod";
import { shareDoc } from "../actions";

const DECISION_LABEL: Record<string, string> = {
  pending: "Pending",
  shortlisted: "Shortlisted",
  interview: "Interview requested",
  declined: "Declined",
};

export default async function SubmissionHistory({ searchParams }: { searchParams: Promise<{ id?: string; status?: string }> }) {
  const { db } = await requireRole(["admin", "super_admin"]);
  const q = await searchParams;
  const id = z.string().uuid().safeParse(q.id);
  if (!id.success) notFound();
  const sid = id.data;

  const [stageRes, fbRes, docRes] = await Promise.all([
    db.from("submission_stage_events")
      .select("event_id,previous_stage,stage,recorded_at,origin")
      .eq("submission_id", sid).order("event_id", { ascending: false }).limit(100),
    db.from("submission_feedback")
      .select("id,decision,rating,feedback,created_at")
      .eq("submission_id", sid).order("created_at", { ascending: false }).limit(100),
    db.from("submission_shared_docs")
      .select("id,label,url,created_at")
      .eq("submission_id", sid).order("created_at", { ascending: false }).limit(100),
  ]);
  const stages = stageRes.error ? [] : stageRes.data ?? [];
  const feedback = fbRes.error ? [] : fbRes.data ?? [];
  const docs = docRes.error ? [] : docRes.data ?? [];

  return (
    <section className="panel scroll">
      <Link href="/crm/submissions">Back to submissions</Link>
      <h1>Submission timeline</h1>
      {q.status === "shared" && <div className="notice ok" role="status">Document shared with the client.</div>}
      {q.status === "docerror" && <div className="notice err" role="alert">Could not share — check the link is a valid http(s) URL.</div>}

      <h2>Stage history</h2>
      {stageRes.error ? <p role="alert">History unavailable.</p> : !stages.length ? <p>No recorded changes.</p> :
        <ol>{stages.map((event) => <li key={event.event_id}>
          <strong>{event.origin === "baseline" ? "Already open at tracking start" : event.previous_stage || "Created"} &rarr; {event.stage}</strong>
          {" "}<time dateTime={event.recorded_at}>{new Date(event.recorded_at).toUTCString()}</time>
        </li>)}</ol>}
      {stages.length === 100 && <p>Showing the latest 100 records.</p>}

      <h2>Client feedback timeline</h2>
      {!feedback.length ? <p>No client feedback yet.</p> :
        <ol>{feedback.map((f) => <li key={f.id}>
          <strong>{DECISION_LABEL[f.decision] ?? f.decision}</strong>
          {f.rating != null ? ` · ${f.rating}/5` : ""}
          {" "}<time dateTime={f.created_at}>{new Date(f.created_at).toUTCString()}</time>
          {f.feedback ? <div style={{ color: "var(--ws-muted)", fontSize: "0.85rem" }}>{f.feedback}</div> : null}
        </li>)}</ol>}

      <h2>Documents shared with client</h2>
      {!docs.length ? <p style={{ color: "var(--ws-muted)" }}>Nothing shared yet.</p> :
        <ul>{docs.map((d) => <li key={d.id}>
          <a href={d.url} target="_blank" rel="noopener noreferrer">{d.label}</a>
          {" "}<time dateTime={d.created_at} style={{ color: "var(--ws-muted)", fontSize: "0.8rem" }}>{new Date(d.created_at).toUTCString()}</time>
        </li>)}</ul>}

      <form action={shareDoc} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "flex-end", marginTop: "0.5rem" }}>
        <input type="hidden" name="submission_id" value={sid} />
        <div>
          <label style={{ display: "block", fontSize: "0.75rem", color: "var(--ws-muted)" }}>Label</label>
          <input name="label" required maxLength={200} placeholder="Branded CV.pdf" />
        </div>
        <div>
          <label style={{ display: "block", fontSize: "0.75rem", color: "var(--ws-muted)" }}>Link (https://…)</label>
          <input name="url" required type="url" maxLength={2000} placeholder="https://…" style={{ width: "18rem" }} />
        </div>
        <SubmitButton pendingLabel="Sharing…">Share with client</SubmitButton>
      </form>
    </section>
  );
}
