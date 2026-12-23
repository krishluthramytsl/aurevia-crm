"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "@/components/crm/icons";
import { createSubmission } from "@/app/(workspace)/crm/submissions/actions";

type Option = { id: string; label: string };

export function NewSubmissionModal({
  candidates,
  jobs,
}: {
  candidates: Option[];
  jobs: Option[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> New Submission
      </Button>
      {open && (
        <div
          className="ws-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="New submission"
          onClick={() => setOpen(false)}
        >
          <div className="ws-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ws-modal-head">
              <h2>New Submission</h2>
              <button type="button" className="ws-x" aria-label="Close" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
            <form className="form two" action={createSubmission}>
              <label>
                Candidate
                <select name="candidate_id" required defaultValue="">
                  <option value="" disabled>
                    Select candidate…
                  </option>
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Job Order
                <select name="job_order_id" required defaultValue="">
                  <option value="" disabled>
                    Select open job…
                  </option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Rate
                <input name="rate" type="number" min={0} step="0.01" placeholder="e.g. 75" />
              </label>
              <label style={{ gridColumn: "1 / -1" }}>
                Notes
                <textarea name="notes" maxLength={4000} rows={3} placeholder="Context for this submission…" />
              </label>
              <label style={{ gridColumn: "1 / -1", display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                <input name="consent" type="checkbox" required />
                <span>I have the candidate&apos;s permission to represent them for this role (right to represent).</span>
              </label>
              <div className="ws-modal-actions">
                <Button type="button" className="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Submit Candidate</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
