"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "@/components/crm/icons";
import { createJob } from "./actions";

type ClientOption = { id: string; name: string };

export function CreateJobModal({ clients }: { clients: ClientOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> Create Job Order
      </Button>
      {open && (
        <div className="ws-modal-backdrop" role="dialog" aria-modal="true" aria-label="Create job order" onClick={() => setOpen(false)}>
          <div className="ws-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ws-modal-head">
              <h2>Create Job Order</h2>
              <button type="button" className="ws-x" aria-label="Close" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
            {clients.length ? (
              <form className="form two" action={createJob}>
                <label style={{ gridColumn: "1 / -1" }}>
                  Client
                  <select name="client_id" required defaultValue="">
                    <option value="" disabled>Select a client…</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label style={{ gridColumn: "1 / -1" }}>
                  Title
                  <input name="title" required maxLength={200} placeholder="e.g. Senior Java Developer" />
                </label>
                <label>
                  Location
                  <input name="location" maxLength={160} placeholder="City, State / Remote" />
                </label>
                <label>
                  Employment Type
                  <select name="employment_type" defaultValue="fulltime">
                    <option value="fulltime">Full-time</option>
                    <option value="contract">Contract</option>
                    <option value="contract_to_hire">Contract-to-hire</option>
                  </select>
                </label>
                <label>
                  Openings
                  <input name="openings" type="number" min={0} max={9999} defaultValue={1} />
                </label>
                <label>
                  Priority
                  <select name="priority" defaultValue="medium">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
                <label>
                  Min Rate <span aria-hidden style={{ color: "var(--gold-deep, #10b981)" }}>*</span>
                  <input name="min_rate" type="number" min={0.01} step="0.01" required placeholder="e.g. 60" />
                </label>
                <label>
                  Max Rate <span aria-hidden style={{ color: "var(--gold-deep, #10b981)" }}>*</span>
                  <input name="max_rate" type="number" min={0.01} step="0.01" required placeholder="e.g. 80" />
                </label>
                <p style={{ gridColumn: "1 / -1", margin: "-0.4rem 0 0", fontSize: "0.85rem", opacity: 0.75 }}>
                  A pay band is required — every published role shows a salary range.
                </p>
                <label style={{ gridColumn: "1 / -1" }}>
                  Description
                  <textarea name="description" maxLength={8000} rows={4} />
                </label>
                <div className="ws-modal-actions">
                  <Button type="button" className="ghost" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Job Order</Button>
                </div>
              </form>
            ) : (
              <p>Add a client first — job orders are opened against a client account.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
